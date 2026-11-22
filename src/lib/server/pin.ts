import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const KEY_LEN = 32;

// Stored as "salt:hash" (hex). A slow, salted hash so a leaked data file
// doesn't reveal PINs at a glance; rate limits do the rest for 4 digits.
export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(pin, salt, KEY_LEN);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export async function verifyPin(pin: string, stored: string | undefined): Promise<boolean> {
  if (!stored) return false;
  const [saltHex, hashHex] = stored.split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(pin, Buffer.from(saltHex, 'hex'), KEY_LEN);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Too easy to guess: all-same digits and straight runs.
const WEAK = new Set(['0123', '1234', '2345', '3456', '4567', '5678', '6789', '9876', '8765', '7654', '6543', '5432', '4321', '3210']);

export function isValidPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4}$/.test(pin) && !/^(\d)\1{3}$/.test(pin) && !WEAK.has(pin);
}

// For admin resets: a random PIN that passes isValidPin.
export function randomPin(): string {
  for (;;) {
    const pin = randomInt(0, 10_000).toString().padStart(4, '0');
    if (isValidPin(pin)) return pin;
  }
}
