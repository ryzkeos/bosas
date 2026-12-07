const accepted = ['image/jpeg', 'image/png', 'image/webp'];
const max_source_bytes = 10 * 1024 * 1024;

export const photo_types = accepted.join(',');

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That File Could Not Be Read As A Picture'));
    image.src = url;
  });
}

export async function square_photo(file: File, size = 256): Promise<string> {
  if (!accepted.includes(file.type)) throw new Error('Choose A JPEG, PNG Or WebP Picture');
  if (file.size > max_source_bytes) throw new Error('Choose A Picture Under 10 MB');
  const url = URL.createObjectURL(file);
  try {
    const image = await load(url);
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    if (side === 0) throw new Error('That File Could Not Be Read As A Picture');
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your Browser Cannot Prepare This Picture');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size, size);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
