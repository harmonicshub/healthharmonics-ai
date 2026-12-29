export const avatarChoices = {
  leaf: { label: 'Mint leaf', symbol: '🌿', color: '#d9f3e7' },
  sun: { label: 'Sunshine', symbol: '☀️', color: '#fff0c9' },
  moon: { label: 'Crescent moon', symbol: '🌙', color: '#ebebfc' },
  butterfly: { label: 'Butterfly', symbol: '🦋', color: '#dfeffd' },
  flower: { label: 'Flower', symbol: '🌺', color: '#f9e3ed' },
  mountain: { label: 'Mountain', symbol: '🏔️', color: '#e6eaf2' }
};

export function isProfilePhoto(value) {
  return typeof value === 'string' && value.length <= 3400 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

export async function prepareProfilePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG, or WebP image under 10 MB.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const crop = Math.min(bitmap.width, bitmap.height);
    for (const size of [96, 80, 64]) {
      canvas.width = size;
      canvas.height = size;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, size, size);
      context.drawImage(bitmap, (bitmap.width - crop) / 2, (bitmap.height - crop) / 2, crop, crop, 0, 0, size, size);
      const photo = canvas.toDataURL('image/jpeg', .75);
      if (isProfilePhoto(photo)) return photo;
    }
    throw new Error('This photo could not be compressed. Try a different image.');
  } finally {
    bitmap.close();
  }
}
