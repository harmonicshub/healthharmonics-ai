const MB = 1024 * 1024;

function draw(source, width, height, limit) {
  const scale = Math.min(1, limit / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const jpeg = canvas => new Promise((resolve, reject) =>
  canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('This file could not be read.')), 'image/jpeg', 0.85));
const thumbnail = canvas => draw(canvas, canvas.width, canvas.height, 240).toDataURL('image/jpeg', 0.6);

// Prepares a chosen file for upload and for showing in the chat.
export async function prepareMedia(file, type) {
  if (type.startsWith('image/')) {
    const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This image could not be read.'); });
    const canvas = draw(bitmap, bitmap.width, bitmap.height, 1568);
    bitmap.close();
    return { kind: 'image', type: 'image/jpeg', file: await jpeg(canvas), thumb: thumbnail(canvas), url: URL.createObjectURL(file) };
  }
  const pdf = type === 'application/pdf';
  if (file.size > (pdf ? 4 * MB : 100 * 1024)) throw new Error(pdf ? 'Choose a PDF under 4 MB.' : 'Choose a text file under 100 KB.');
  return { kind: pdf ? 'pdf' : 'text', type, file, url: URL.createObjectURL(file) };
}

// Speech-to-text accepts WAV but not the WebM that many browsers record, so convert to 16 kHz mono WAV.
export async function toWav(sound) {
  const context = new AudioContext();
  let decoded;
  try {
    decoded = await context.decodeAudioData(await sound.arrayBuffer());
  } finally {
    context.close().catch(() => {});
  }
  const rate = 16000;
  if (decoded.duration > 300) throw new Error('Record a voice note shorter than five minutes.');
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * rate)), rate);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const samples = (await offline.startRendering()).getChannelData(0);
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const word = (offset, text) => [...text].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  word(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); word(8, 'WAVE'); word(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  word(36, 'data'); view.setUint32(40, samples.length * 2, true);
  samples.forEach((value, index) => view.setInt16(44 + index * 2, Math.max(-1, Math.min(1, value)) * 0x7fff, true));
  return new Blob([view], { type: 'audio/wav' });
}
