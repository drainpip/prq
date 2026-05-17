import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

function deriveKey(secret: string, purpose: string): Buffer {
  return Buffer.from(
    createHmac('sha256', secret).update(purpose).digest('hex').slice(0, 64),
    'hex',
  );
}

export function encrypt(plaintext: string, secret: string): string {
  const key = deriveKey(secret, 'encryption');
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${tag}:${encrypted}`;
}

export function decrypt(ciphertext: string, secret: string): string {
  const key = deriveKey(secret, 'encryption');
  const [ivHex, tagHex, encrypted] = ciphertext.split(':');
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function createSession(userId: number, secret: string): string {
  const key = deriveKey(secret, 'session');
  const sig = createHmac('sha256', key).update(String(userId)).digest('hex');
  return `${userId}.${sig}`;
}

export function verifySession(token: string, secret: string): number | null {
  const dotIndex = token.indexOf('.');
  if (dotIndex === -1) return null;

  const userIdStr = token.slice(0, dotIndex);
  const sig = token.slice(dotIndex + 1);
  const userId = parseInt(userIdStr, 10);
  if (isNaN(userId)) return null;

  const key = deriveKey(secret, 'session');
  const expected = createHmac('sha256', key).update(userIdStr).digest('hex');

  try {
    if (timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))) {
      return userId;
    }
  } catch {
    return null;
  }
  return null;
}
