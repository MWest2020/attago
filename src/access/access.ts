// Who may start a workout: the first 7 days everyone, after that whoever bought the €1 unlock on
// Google Play or entered a code. Only in the Android app; the web demo is always open.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPlayBilling, isAndroidApp, type Billing, type StoreResult } from './playBilling';
import { verifyCode, type CodeResult } from './unlockCode';

export const TRIAL_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const KEY = {
  trialStart: 'attago_trial_start',
  /** Google Play's last answer, so a buyer can also train offline. */
  bought: 'attago_bought',
  code: 'attago_code',
  /** Google Play has offered the unlock on this phone. */
  offered: 'attago_offered',
};

export type AccessStatus = 'web' | 'trial' | 'expired' | 'lifetime';

export interface AccessState {
  status: AccessStatus;
  daysLeft: number;
  /** The free days are over and the unlock can be bought here. A phone where Google Play never
   *  offered it (an APK from GitHub) is not locked: nobody is shut out without a way to pay. */
  locked: boolean;
  price: string;
}

export interface Access {
  getState(): AccessState;
  /** Looks at the clock again: the free days can end while the app is open. */
  refresh(): AccessState;
  subscribe(fn: () => void): () => void;
  start(): Promise<void>;
  buy(): Promise<StoreResult>;
  restore(): Promise<StoreResult>;
  redeem(input: string): Promise<CodeResult>;
}

interface AccessOptions {
  billing: Billing | null; // null: the web demo
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  now?: () => number;
  verify?: (input: string) => Promise<CodeResult>;
}

export function createAccess({ billing, storage, now = Date.now, verify = verifyCode }: AccessOptions): Access {
  const listeners = new Set<() => void>();
  const read = (key: string) => {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  };
  const write = (key: string, value: string | null) => {
    try {
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
    } catch {
      // storage is blocked: this session still works
    }
  };

  let bought = read(KEY.bought) === '1';
  let code = read(KEY.code);
  let trialStart = Number(read(KEY.trialStart));
  if (billing && !trialStart) {
    trialStart = now();
    write(KEY.trialStart, String(trialStart));
  }

  const compute = (): AccessState => {
    if (!billing) return { status: 'web', daysLeft: 0, locked: false, price: '' };
    const passed = Math.max(0, now() - trialStart) / DAY_MS;
    const daysLeft = Math.max(0, Math.ceil(TRIAL_DAYS - passed));
    const status = bought || code ? 'lifetime' : daysLeft > 0 ? 'trial' : 'expired';
    return {
      status,
      daysLeft,
      locked: status === 'expired' && read(KEY.offered) === '1',
      price: billing.price(),
    };
  };
  let state = compute();
  const refresh = () => {
    const next = compute();
    if (JSON.stringify(next) !== JSON.stringify(state)) {
      state = next;
      listeners.forEach((fn) => fn());
    }
    return state;
  };

  const setBought = (owned: boolean) => {
    bought = owned;
    write(KEY.bought, owned ? '1' : null);
    refresh();
  };
  billing?.onOwnedChange(setBought);

  /** Only a clear answer from Google Play changes what is open; no answer keeps the last one. */
  const settle = (result: StoreResult) => {
    if (result.ok) {
      write(KEY.offered, '1');
      setBought(result.owned);
    }
    return result;
  };
  const ask = async (question: (store: Billing) => Promise<StoreResult>): Promise<StoreResult> => {
    if (!billing) return { ok: false, reason: 'no-store' };
    try {
      return settle(await question(billing));
    } catch {
      return { ok: false, reason: 'failed' };
    }
  };

  return {
    getState: () => state,
    refresh,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    async start() {
      if (code) {
        const result = await verify(code);
        // a phone that cannot check it (any more) keeps it; a forged or revoked code goes
        if (result.ok === false && result.reason !== 'unsupported') {
          code = null;
          write(KEY.code, null);
          refresh();
        }
      }
      await ask((store) => store.start());
    },
    buy: () => ask((store) => store.buy()),
    restore: () => ask((store) => store.restore()),
    async redeem(input) {
      const result = await verify(input);
      if (result.ok) {
        code = result.code;
        write(KEY.code, code);
        refresh();
      }
      return result;
    },
  };
}

export function useAccess(): [AccessState, Access] {
  const [access] = useState(() =>
    createAccess({ billing: isAndroidApp() ? createPlayBilling() : null, storage: window.localStorage })
  );
  useEffect(() => {
    void access.start();
  }, [access]);
  return [useSyncExternalStore(access.subscribe, access.getState), access];
}
