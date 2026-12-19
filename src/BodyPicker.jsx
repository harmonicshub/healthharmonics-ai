import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const sections = [
  ['Head', 0, 3.35, 0, .27, .35, .24],
  ['Neck', 0, 2.96, 0, .13, .22, .14],
  ['Chest', 0, 2.64, 0, .46, .38, .25],
  ['Abdomen', 0, 2.18, 0, .34, .37, .22],
  ['Pelvis', 0, 1.88, 0, .39, .26, .24],
];
for (const [side, x] of [['Right', -1], ['Left', 1]]) {
  sections.push(
    [side+' shoulder', x*.44, 2.73, 0, .19, .22, .20],
    [side+' upper arm', x*.57, 2.45, 0, .14, .30, .15, -x*.25],
    [side+' elbow', x*.65, 2.19, 0, .13, .14, .13],
    [side+' forearm', x*.7, 1.95, 0, .11, .24, .12, -x*.19],
    [side+' hand', x*.77, 1.69, .01, .095, .16, .08],
    [side+' thigh', x*.21, 1.49, 0, .19, .43, .20, -x*.05],
    [side+' knee', x*.23, 1.10, .02, .14, .16, .16],
    [side+' lower leg', x*.245, .77, 0, .13, .35, .15],
    [side+' ankle', x*.25, .46, 0, .10, .13, .12],
    [side+' foot', x*.25, .32, .10, .13, .10, .24]
  );
}
const regions = [...sections.map(([label]) => label), 'Upper back', 'Lower back'];

export default function BodyPicker({ onAdd, onClose }) {
  const canvas = useRef(null);
  const controls = useRef(null);
  const [location, setLocation] = useState('');
  const [surface, setSurface] = useState('');
  const [duration, setDuration] = useState('');
  const [unit, setUnit] = useState('days');
  const [intensity, setIntensity] = useState('');
  const [notes, setNotes] = useState('');
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: element, alpha: true, antialias: true });
    } catch {
      const task = setTimeout(() => setUnavailable(true), 0);
      return () => clearTimeout(task);
    }
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1.65, 1.65, 2.0, -2.0, .1, 30);
    camera.position.set(0, 1.94, 7);
    camera.lookAt(0, 1.94, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x47536a, 2.2));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(-3, 5, 5);
    scene.add(light);
    const body = new THREE.Group();
    scene.add(body);
    const geometry = new THREE.SphereGeometry(1, 32, 20);
    const material = new THREE.MeshStandardMaterial({ color: 0xaab6bc, roughness: .8 });
    for (const [label, x, y, z, sx, sy, sz, angle = 0] of sections) {
      const part = new THREE.Mesh(geometry, material);
      part.position.set(x, y, z);
      part.scale.set(sx, sy, sz);
      part.rotation.z = angle;
      part.name = label;
      body.add(part);
    }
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
      camera.left = -2 * aspect;
      camera.right = 2 * aspect;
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
      const hit = ray.intersectObjects(body.children, false)[0];
      if (!hit) return;
      point.copy(body.worldToLocal(hit.point.clone()));
      marker.visible = true;
      const label = hit.object.name;
      setSurface(point.z < -.08 ? 'Back' : point.z > .08 ? 'Front' : 'Side');
      setLocation(point.z < -.10 && (label === 'Chest' || label === 'Abdomen')
        ? label === 'Chest' ? 'Upper back' : 'Lower back' : label);
      draw();
    }
    function cancel() { drag = null; }
    controls.current = {
      rotate: (angle, relative = false) => {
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
      observer.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', cancel);
      geometry.dispose(); material.dispose(); markerMaterial.dispose(); renderer.dispose();
      controls.current = null;
    };
  }, []);

  return <section className="symptom" aria-label="Symptom details">
    <header className="section-header"><h2>Where does it hurt?</h2><button type="button" onClick={onClose} aria-label="Close symptom picker">Close</button></header>
    <canvas ref={canvas} className="body-canvas" hidden={unavailable} aria-label="Rotatable 3D body. Drag to rotate and tap to select." />
    {unavailable ? <p>Choose a body region below.</p> : <div className="body-controls">
      <button type="button" onClick={() => controls.current?.rotate(-Math.PI/4, true)}>Rotate left</button>
      <button type="button" onClick={() => controls.current?.rotate(0)}>Front</button>
      <button type="button" onClick={() => controls.current?.rotate(Math.PI)}>Back</button>
      <button type="button" onClick={() => controls.current?.rotate(Math.PI/4, true)}>Rotate right</button>
    </div>}
    <form onSubmit={event => {
      event.preventDefault();
      onAdd({ location, surface, duration, unit, intensity, notes: notes.trim() });
    }}>
      <label>Body region<select required value={location} onChange={event => {
        setLocation(event.target.value); setSurface(''); controls.current?.clear();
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
