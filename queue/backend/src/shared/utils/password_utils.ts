import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';

const KEY_LENGTH = 64;

function derive_key(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hash_password(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive_key(password, salt);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verify_password(password: string, stored: string): Promise<boolean> {
  const [salt_hex, key_hex] = stored.split(':');
  if (!salt_hex || !key_hex) return false;
  const expected = Buffer.from(key_hex, 'hex');
  const actual = await derive_key(password, Buffer.from(salt_hex, 'hex'));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function create_session_token(): string {
  return randomBytes(32).toString('hex');
}

export function hash_session_token(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
