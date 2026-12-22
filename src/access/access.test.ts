import assert from 'node:assert/strict';
import test from 'node:test';
import { createAccess, TRIAL_DAYS } from './access';
import type { Billing, StoreResult } from './playBilling';
import { UNLOCK_PUBLIC_KEY, verifyCode } from './unlockCode';

const DAY = 24 * 60 * 60 * 1000;

function phone(answers: { start?: StoreResult; buy?: StoreResult; restore?: StoreResult } = {}) {
  const data = new Map<string, string>();
  const clock = { now: 1_800_000_000_000 };
  const none: StoreResult = { ok: false, reason: 'no-store' };
  let tell = (_owned: boolean) => {};
  const billing: Billing = {
    start: async () => answers.start ?? none,
    buy: async () => answers.buy ?? none,
    restore: async () => answers.restore ?? none,
    price: () => '€ 1,00',
    onOwnedChange: (fn) => {
      tell = fn;
    },
  };
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
  const open = (verify?: typeof verifyCode) =>
    createAccess({ billing, storage, now: () => clock.now, ...(verify ? { verify } : {}) });
  return { answers, clock, open, storage, tell: (owned: boolean) => tell(owned) };
}

const FOR_SALE: StoreResult = { ok: true, owned: false };

test('the web demo is always open', () => {
  const access = createAccess({ billing: null, storage: phone().storage });
  assert.deepEqual(access.getState(), { status: 'web', daysLeft: 0, locked: false, price: '' });
});

test('7 free days, then the workout is locked until it is bought', async () => {
  const p = phone({ start: FOR_SALE, buy: { ok: true, owned: true } });
  const access = p.open();
  await access.start();
  assert.equal(access.getState().daysLeft, TRIAL_DAYS);
  p.clock.now += 7 * DAY - 1000;
  assert.deepEqual([access.refresh().status, access.refresh().daysLeft], ['trial', 1]);
  p.clock.now += 1000;
  assert.equal(access.refresh().locked, true);
  assert.equal(p.open().getState().locked, true, 'also after a restart');
  await access.buy();
  assert.deepEqual([access.getState().status, access.getState().locked], ['lifetime', false]);
  p.answers.start = { ok: false, reason: 'no-store' };
  const offline = p.open();
  await offline.start();
  assert.equal(offline.getState().status, 'lifetime', 'a buyer keeps it offline');
});

test('cancelled, failed or pending does not unlock; a pending payment unlocks when it arrives', async () => {
  const p = phone({ start: FOR_SALE });
  const access = p.open();
  for (const buy of [
    { ok: false, reason: 'cancelled' },
    { ok: false, reason: 'failed' },
    { ok: true, owned: false, pending: true },
  ] as StoreResult[]) {
    p.answers.buy = buy;
    await access.buy();
    assert.equal(access.getState().status, 'trial');
  }
  p.tell(true);
  assert.equal(access.getState().status, 'lifetime');
});

test('a refund locks again', async () => {
  const p = phone({ start: { ok: true, owned: true } });
  await p.open().start();
  p.clock.now += 8 * DAY;
  p.answers.start = FOR_SALE;
  const access = p.open();
  assert.equal(access.getState().status, 'lifetime');
  await access.start();
  assert.equal(access.getState().locked, true);
});

test('a phone where Google Play never offered the unlock is not locked', async () => {
  const p = phone();
  await p.open().start();
  p.clock.now += 30 * DAY;
  const { status, locked } = p.open().getState();
  assert.deepEqual([status, locked], ['expired', false]);
});

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64url');
async function issuer() {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  const publicKey = b64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
  const mint = async (product = 1, id = 7) => {
    const payload = new Uint8Array([1, product, 0, 0, 80, 1, ...Array(10).fill(id)]);
    const signed = new Uint8Array([...new TextEncoder().encode('bazibo-unlock-v1'), ...payload]);
    const sig = new Uint8Array(await crypto.subtle.sign('Ed25519', pair.privateKey, signed));
    return `BZB1.${b64(payload)}.${b64(sig)}`;
  };
  return { publicKey, mint };
}

test('a code: bare, wrapped or as a link; not a forged, foreign or revoked one', async () => {
  const { publicKey, mint } = await issuer();
  const code = await mint();
  for (const input of [code, ` ${code.slice(0, 40)}\n${code.slice(40)} `, `https://bazibo.nl/#unlock=${code}`]) {
    assert.deepEqual(await verifyCode(input, { publicKey }), { ok: true, code, id: '07'.repeat(10) });
  }
  const reason = async (input: string, options = {}) => {
    const result = await verifyCode(input, { publicKey, ...options });
    return result.ok === false ? result.reason : 'ok';
  };
  assert.equal(await reason(''), 'format');
  assert.equal(await reason(await mint(2)), 'format');
  assert.equal(await reason('x'.repeat(5000)), 'format');
  assert.equal(await reason(code, { publicKey: UNLOCK_PUBLIC_KEY }), 'signature');
  assert.equal(await reason(code.replace(/^(BZB1\..{12})(.)/, (_, a, b) => a + (b === 'A' ? 'B' : 'A'))), 'signature');
  assert.equal(await reason(code, { revoked: ['07'.repeat(10)] }), 'revoked');
});

test('a code unlocks, survives a "not bought" from Google Play and goes when revoked', async () => {
  const { publicKey, mint } = await issuer();
  const code = await mint();
  const p = phone({ start: FOR_SALE });
  await p.open((input) => verifyCode(input, { publicKey })).redeem(code);
  const next = p.open((input) => verifyCode(input, { publicKey }));
  await next.start();
  assert.equal(next.getState().status, 'lifetime');
  const old = p.open(async () => ({ ok: false, reason: 'unsupported' }));
  await old.start();
  assert.equal(old.getState().status, 'lifetime');
  const revoked = p.open(async () => ({ ok: false, reason: 'revoked' }));
  await revoked.start();
  assert.equal(revoked.getState().status, 'trial');
});
