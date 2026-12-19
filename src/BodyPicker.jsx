import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const autoRotationSpeed = 2 * Math.PI / 120_000; // One turn every two minutes.

const limbRegions = ['shoulder', 'upper arm', 'elbow', 'forearm', 'hand', 'thigh', 'knee', 'lower leg', 'ankle', 'foot'];
const regions = [
  'Head', 'Neck', 'Chest', 'Abdomen', 'Pelvis', 'Upper back', 'Lower back',
  ...['Left', 'Right'].flatMap(side => limbRegions.map(region => side + ' ' + region))
];

function bodyRegion({ x, y, z }) {
  const side = x > 0 ? 'Left ' : 'Right ';
  const width = Math.abs(x);
  if (y > 3.19) return 'Head';
  if (y > 3.04 && width < .2) return 'Neck';
  if (width > .65 && y > 1.45 && y <= 1.82) return side + 'hand';
  if (width > .43 && y > 1.82) {
    if (y > 2.93) return side + 'shoulder';
    if (y > 2.65) return side + 'upper arm';
    if (y > 2.49) return side + 'elbow';
    return side + (y > 2.19 ? 'forearm' : 'hand');
  }
  if (y > 2.63) return z < 0 ? 'Upper back' : 'Chest';
  if (y > 2.15) return z < 0 ? 'Lower back' : 'Abdomen';
  if (y > 1.72) return 'Pelvis';
  if (y > 1.03) return side + 'thigh';
  if (y > .82) return side + 'knee';
  if (y > .25) return side + 'lower leg';
  return side + (y > .13 ? 'ankle' : 'foot');
}

function disposeModel(model) {
  model.traverse(object => {
    if (object.isMesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });
}

export default function BodyPicker({ onAdd, onClose, modelType, onModelChange }) {
  const canvas = useRef(null);
  const controls = useRef(null);
  const [location, setLocation] = useState('');
  const [surface, setSurface] = useState('');
  const [duration, setDuration] = useState('');
  const [unit, setUnit] = useState('days');
  const [intensity, setIntensity] = useState('');
  const [notes, setNotes] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [autoRotate, setAutoRotate] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (!modelType) return;
    const element = canvas.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: element, alpha: true, antialias: true });
    } catch {
      const task = setTimeout(() => setUnavailable(true), 0);
      return () => clearTimeout(task);
    }
    const scene = new THREE.Scene();
    const viewHalfHeight = 2.05;
    const camera = new THREE.OrthographicCamera(-1.65, 1.65, viewHalfHeight, -viewHalfHeight, .1, 30);
    camera.position.set(0, 2.67, 7);
    camera.lookAt(0, 1.8, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x47536a, 2.2));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(-3, 5, 5);
    scene.add(light);
    const body = new THREE.Group();
    scene.add(body);
    const platformHeight = .12;
    const platformGeometry = new THREE.CylinderGeometry(.82, .89, platformHeight, 64);
    const platformMaterial = new THREE.MeshStandardMaterial({ color: 0x376671, roughness: .78 });
    const platform = new THREE.Mesh(platformGeometry, platformMaterial);
    platform.position.y = -platformHeight / 2;
    platform.visible = false;
    scene.add(platform);
    const geometry = new THREE.SphereGeometry(1, 24, 16);
    let disposed = false;
    let model;
    new GLTFLoader().load(modelType === 'female' ? '/body-model-female.glb' : '/body-model.glb', asset => {
      if (disposed) {
        disposeModel(asset.scene);
        return;
      }
      model = asset.scene;
      body.add(model);
      platform.visible = true;
      setModelReady(true);
      draw();
    }, undefined, () => {
      if (!disposed) setUnavailable(true);
    });
    const markerMaterial = new THREE.MeshBasicMaterial({ color: 0x00a68b });
    const marker = new THREE.Mesh(geometry, markerMaterial);
    marker.scale.setScalar(.065);
    marker.visible = false;
    scene.add(marker);
    const point = new THREE.Vector3();
    const ray = new THREE.Raycaster();
    function draw() {
      marker.position.copy(body.localToWorld(point.clone()));
      renderer.render(scene, camera);
    }
    function resize() {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      const aspect = width / height;
      camera.left = -viewHalfHeight * aspect;
      camera.right = viewHalfHeight * aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      draw();
    }
    let drag;
    function down(event) {
      drag = { x: event.clientX, y: event.clientY, rotation: body.rotation.y };
      element.setPointerCapture(event.pointerId);
    }
    function move(event) {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      if (Math.abs(dx) < 5 && !drag.moved) return;
      drag.moved = true;
      setAutoRotate(false);
      body.rotation.y = drag.rotation + dx * .015;
      draw();
    }
    function up(event) {
      if (!drag) return;
      const { x, y, moved } = drag;
      drag = null;
      if (moved || Math.hypot(event.clientX-x, event.clientY-y) > 8) return;
      const rect = element.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(
        (event.clientX-rect.left)/rect.width*2-1,
        -(event.clientY-rect.top)/rect.height*2+1
      ), camera);
      const hit = model && ray.intersectObject(model, true)[0];
      if (!hit) return;
      setAutoRotate(false);
      point.copy(body.worldToLocal(hit.point.clone()));
      marker.visible = true;
      setSurface(point.z < -.08 ? 'Back' : point.z > .08 ? 'Front' : 'Side');
      setLocation(bodyRegion(point));
      draw();
    }
    function cancel() { drag = null; }
    controls.current = {
      setAutoRotate(enabled) {
        let previousTime;
        renderer.setAnimationLoop(enabled ? time => {
          const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 50);
          previousTime = time;
          if (!model || drag || document.hidden) return;
          body.rotation.y += elapsed * autoRotationSpeed;
          draw();
        } : null);
      },
      rotate: (angle, relative = false) => {
        setAutoRotate(false);
        body.rotation.y = relative ? body.rotation.y + angle : angle;
        draw();
      },
      clear: () => { marker.visible = false; draw(); }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', cancel);
    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', cancel);
      disposed = true;
      if (model) disposeModel(model);
      platformGeometry.dispose();
      platformMaterial.dispose();
      geometry.dispose(); markerMaterial.dispose(); renderer.dispose();
      controls.current = null;
    };
  }, [modelType]);

  useEffect(() => {
    controls.current?.setAutoRotate(autoRotate);
  }, [autoRotate, modelType]);

  function changeModel(next) {
    if (next === modelType) return;
    setModelReady(false); setUnavailable(false); setLocation(''); setSurface('');
    onModelChange(next);
  }

  return <section className="symptom" aria-label="Symptom details">
    <header className="section-header"><h2>Where does it hurt?</h2><button type="button" onClick={onClose} aria-label="Close symptom picker">Close</button></header>
    <div className="model-controls" role="group" aria-label="Choose a body model">
      <button type="button" aria-pressed={modelType === 'male'} onClick={() => changeModel('male')}>Male</button>
      <button type="button" aria-pressed={modelType === 'female'} onClick={() => changeModel('female')}>Female</button>
    </div>
    <canvas ref={canvas} className="body-canvas" hidden={!modelType || unavailable} aria-label="Rotatable 3D body. Drag to rotate and tap to select." />
    {modelType && !unavailable && !modelReady && <p role="status">Loading body model…</p>}
    {!modelType || unavailable ? <p>Choose a body model above or select a body region below.</p> : <div className="body-controls">
      <button type="button" onClick={() => controls.current?.rotate(-Math.PI/4, true)}>Rotate left</button>
      <button type="button" onClick={() => controls.current?.rotate(0)}>Front</button>
      <button type="button" onClick={() => controls.current?.rotate(Math.PI)}>Back</button>
      <button type="button" onClick={() => controls.current?.rotate(Math.PI/4, true)}>Rotate right</button>
      <button type="button" disabled={!modelReady} onClick={() => setAutoRotate(!autoRotate)}>
        {autoRotate ? 'Pause auto-rotation' : 'Resume auto-rotation'}
      </button>
    </div>}
    <form onSubmit={event => {
      event.preventDefault();
      onAdd({ location, surface, duration, unit, intensity, notes: notes.trim() });
    }}>
      <label>Body region<select required value={location} onChange={event => {
        setAutoRotate(false); setLocation(event.target.value); setSurface(''); controls.current?.clear();
      }}><option value="">Choose a region</option>{regions.map(region => <option key={region}>{region}</option>)}</select></label>
      {surface && <p className="muted">Selected surface: {surface}</p>}
      <div className="fields"><label>How long?<input required type="number" min="1" max="999" value={duration} onChange={event => setDuration(event.target.value)} /></label>
        <label>Unit<select value={unit} onChange={event => setUnit(event.target.value)}>{['minutes','hours','days','weeks','months','years'].map(item => <option key={item}>{item}</option>)}</select></label></div>
      <div><label htmlFor="pain-intensity">Pain intensity</label><select id="pain-intensity" required value={intensity} onChange={event => setIntensity(event.target.value)}>
        <option value="">Choose 0–10</option>{Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}{i === 0 ? ' — No pain' : i === 10 ? ' — Worst imaginable pain' : ''}</option>)}
      </select></div>
      {intensity !== '' && <input aria-label="Adjust pain intensity" type="range" min="0" max="10" value={intensity} onChange={event => setIntensity(event.target.value)} />}
      <label>Notes (optional)<textarea maxLength={500} value={notes} onChange={event => setNotes(event.target.value)} /></label>
      <button className="primary">Add to chat</button>
    </form>
  </section>;
}
