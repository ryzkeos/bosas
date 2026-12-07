import { HttpError } from './http_utils.js';

export const max_avatar_bytes = 150 * 1024;
export const max_avatar_request_bytes = 300 * 1024;

const pattern = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

function matches_type(type: string, bytes: Buffer): boolean {
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP';
}

export function decode_avatar(value: unknown): { image: Buffer; type: string } {
  if (typeof value !== 'string') throw new HttpError(400, 'image is required');
  const found = pattern.exec(value);
  if (!found) throw new HttpError(400, 'image must be a jpeg, png or webp picture');
  const type = found[1]!;
  const image = Buffer.from(found[2]!, 'base64');
  if (image.length === 0 || !matches_type(type, image)) throw new HttpError(400, 'image must be a jpeg, png or webp picture');
  if (image.length > max_avatar_bytes) throw new HttpError(400, 'image is too large. pick a smaller picture');
  return { image, type };
}
