// One code for all our apps (Mark, 16 Dec 2026). The code is Bazibo's, format v1, minted by the
// issuer in MWest2020/internetnl-cli and checked here offline, exactly as Bazibo and Cortibo do
// (MWest2020/bazibo web/js/unlock-code.js):
//   code    = "BZB1." + b64url(payload) + "." + b64url(sig)      (base64url, no padding)
//   payload = 16 bytes: [0] version 1, [1] product 1 (full version), [2..5] issued day,
//             [6..15] the code id
//   sig     = Ed25519 over "bazibo-unlock-v1" || payload
// Nothing is sent and a code is never logged.

const CODE_RE = /^BZB1\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{86})$/;
const CONTEXT = 'bazibo-unlock-v1';
/** The most text we look at (a code wrapped in a mail, or the mail's link). */
const MAX_INPUT = 400;

/** The issuer's public key (raw 32 bytes, base64url), the same as Bazibo's UNLOCK_PUBLIC_KEY. */
export const UNLOCK_PUBLIC_KEY = 'Dpnm6nFTwx1A-kFUf7IMoz4SVUF-O_biI-edjvzpP_4';

/** Code ids that no longer open anything: keep level with Bazibo's web/js/revoked.js. */
export const REVOKED: readonly string[] = [];

export type CodeResult =
  | { ok: true; code: string; id: string }
  | { ok: false; reason: 'format' | 'signature' | 'revoked' | 'unsupported' };

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Strict base64url: null for unused bits that are not zero, so a code has exactly one spelling. */
function decode(text: string, size: number): Uint8Array<ArrayBuffer> | null {
  const out = new Uint8Array(size);
  let acc = 0;
  let bits = 0;
  let at = 0;
  for (const ch of text) {
    acc = (acc << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      if (at < size) out[at++] = (acc >> bits) & 0xff;
      acc &= (1 << bits) - 1;
    }
  }
  return at === size && acc === 0 ? out : null;
}

/** The code in what was pasted: the bare code (a mail may have wrapped it) or the mail's link. */
function extract(input: string): string {
  if (input.length > MAX_INPUT) return '';
  const text = input.replace(/[\s\u200B-\u200D\u2060\uFEFF]+/g, '');
  return /[#?&]unlock=([A-Za-z0-9._-]+)/.exec(text)?.[1] ?? text;
}

export async function verifyCode(
  input: string,
  { publicKey = UNLOCK_PUBLIC_KEY, revoked = REVOKED }: { publicKey?: string; revoked?: readonly string[] } = {}
): Promise<CodeResult> {
  const code = extract(input);
  const match = CODE_RE.exec(code);
  const payload = match && decode(match[1], 16);
  const sig = match && decode(match[2], 64);
  if (!payload || !sig || payload[0] !== 1 || payload[1] !== 1) return { ok: false, reason: 'format' };

  const raw = decode(publicKey, 32);
  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey('raw', raw!, { name: 'Ed25519' }, false, ['verify']);
  } catch {
    return { ok: false, reason: 'unsupported' }; // an old Android WebView (before Chrome 137)
  }
  const context = new TextEncoder().encode(CONTEXT);
  const data = new Uint8Array(context.length + payload.length);
  data.set(context);
  data.set(payload, context.length);
  const good = await crypto.subtle.verify({ name: 'Ed25519' }, key, sig, data).catch(() => false);
  if (!good) return { ok: false, reason: 'signature' };

  const id = Array.from(payload.subarray(6), (b) => b.toString(16).padStart(2, '0')).join('');
  return revoked.includes(id) ? { ok: false, reason: 'revoked' } : { ok: true, code, id };
}
