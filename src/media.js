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
