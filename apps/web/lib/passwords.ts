/**
 * Rank Coterie — password hashing (Node's built-in scrypt).
 *
 * scrypt is a memory-hard KDF recommended for password storage. The stored value
 * bundles algorithm params, salt, and hash so it is self-describing:
 *
 *   scrypt$N$r$p$saltB64$hashB64
 *
 * Pure functions — unit-testable, no native deps.
 */
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const N = 65536; // CPU/memory cost (2^16)
const R = 8;
const P = 1;
const KEYLEN = 64;
const SALT_LEN = 16;
// scrypt needs roughly 128 * N * r bytes; allow headroom for N=65536, r=8 (~64MB).
const MAXMEM = 256 * 1024 * 1024;

export function hashPassword(plain: string): string {
  const salt = randomBytes(SALT_LEN);
  const hash = scryptSync(plain, salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

/** True when a stored hash uses weaker parameters than current hashing. */
export function passwordNeedsRehash(stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return true;
  return Number(parts[1]) < N;
}

export function verifyPassword(stored: string, plain: string): boolean {
  if (!stored || !plain) return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, nStr, rStr, pStr, saltB64, hashB64] = parts;
  const n = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p)) return false;

  try {
    const salt = Buffer.from(saltB64, "base64");
    const expected = Buffer.from(hashB64, "base64");
    const actual = scryptSync(plain, salt, expected.length, { N: n, r, p, maxmem: MAXMEM });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
