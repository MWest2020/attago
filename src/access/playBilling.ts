// The €1 purchase through Google Play, the way Bazibo and Cortibo do it (MWest2020/zirabo
// public/js/klassiek/billing-native.js). It wraps the open-source cordova-plugin-purchase (MIT),
// whose JavaScript the Android app injects. There is no receipt server: Google Play's own purchase
// record on the device is the truth, and nothing here makes a network request of its own.

/** The one-time product in Play Console (Monetise > Products > One-time products). */
export const PRODUCT_ID = 'full_unlock';

export type StoreResult =
  | { ok: true; owned: boolean; pending?: boolean }
  | { ok: false; reason: 'no-store' | 'cancelled' | 'failed' };

export interface Billing {
  /** Connects to the store; `owned` is what Google Play says now. */
  start(): Promise<StoreResult>;
  buy(): Promise<StoreResult>;
  restore(): Promise<StoreResult>;
  /** Google Play's own price text, or '' when unknown. Never a price of ours. */
  price(): string;
  onOwnedChange(fn: (owned: boolean) => void): void;
}

/** The part of cordova-plugin-purchase that is used here. */
interface PurchaseStore {
  verbosity: number;
  register(products: { id: string; type: string; platform: string }[]): void;
  when(): PurchaseEvents;
  initialize(platforms: string[]): Promise<unknown>;
  update(): Promise<unknown>;
  owned(product: { id: string; platform: string }): boolean;
  get(id: string, platform: string): { pricing?: { price?: string }; getOffer(): object | undefined } | undefined;
  order(offer: object): Promise<{ code: number } | undefined>;
  restorePurchases(): Promise<{ code: number } | undefined>;
}
interface PurchaseEvents {
  approved(fn: (transaction: { finish(): void }) => void): PurchaseEvents;
  finished(fn: () => void): PurchaseEvents;
  receiptUpdated(fn: () => void): PurchaseEvents;
}
interface PurchasePlugin {
  store: PurchaseStore;
  Platform: { GOOGLE_PLAY: string };
  ProductType: { NON_CONSUMABLE: string };
  LogLevel: { WARNING: number };
  ErrorCode: { PAYMENT_CANCELLED: number };
}
type AppWindow = Window & {
  CdvPurchase?: PurchasePlugin;
  Capacitor?: { getPlatform?(): string };
};

export function isAndroidApp(win: Window = window): boolean {
  return (win as AppWindow).Capacitor?.getPlatform?.() === 'android';
}

const NO_STORE: StoreResult = { ok: false, reason: 'no-store' };
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function createPlayBilling(
  win: Window = window,
  { pluginWaitMs = 8000, startWaitMs = 15000, orderWaitMs = 8000 } = {}
): Billing {
  const listeners: ((owned: boolean) => void)[] = [];
  let plugin: PurchasePlugin | undefined;
  let registered = false;
  let ready = false;
  let starting: Promise<StoreResult> | null = null;

  const product = () => plugin?.store.get(PRODUCT_ID, plugin.Platform.GOOGLE_PLAY);
  const owned = () => !!plugin?.store.owned({ id: PRODUCT_ID, platform: plugin.Platform.GOOGLE_PLAY });
  // only once the store has answered, so a half-loaded store never locks someone who paid
  const emit = () => {
    if (ready) listeners.forEach((fn) => fn(owned()));
  };

  async function findPlugin() {
    for (let waited = 0; waited <= pluginWaitMs; waited += 100) {
      plugin = (win as AppWindow).CdvPurchase;
      if (plugin?.store) return true;
      await wait(100);
    }
    return false;
  }

  async function connect(): Promise<StoreResult> {
    if (!plugin?.store && !(await findPlugin())) return NO_STORE;
    const { store, Platform, ProductType, LogLevel } = plugin!;
    try {
      if (registered) {
        await store.update(); // the plugin sets up only once
      } else {
        registered = true;
        store.verbosity = LogLevel.WARNING;
        store.register([{ id: PRODUCT_ID, type: ProductType.NON_CONSUMABLE, platform: Platform.GOOGLE_PLAY }]);
        store
          .when()
          // finish() acknowledges the purchase; without it Google refunds after three days
          .approved((transaction) => transaction.finish())
          .finished(emit)
          .receiptUpdated(emit);
        await store.initialize([Platform.GOOGLE_PLAY]);
      }
    } catch {
      return NO_STORE;
    }
    // offline, no Google Play, or an app that Play does not know: ask again at the next buy
    if (!product() && !owned()) return NO_STORE;
    ready = true;
    emit();
    return { ok: true, owned: owned() };
  }

  function start(): Promise<StoreResult> {
    starting ??= connect().then((result) => {
      if (!result.ok) starting = null;
      return result;
    });
    return Promise.race([starting, wait(startWaitMs).then(() => NO_STORE)]);
  }

  return {
    start,
    async buy() {
      const started = await start();
      if (!started.ok) return started;
      if (owned()) return { ok: true, owned: true };
      const offer = product()?.getOffer();
      if (!offer) return NO_STORE;
      const error = await plugin!.store.order(offer);
      if (error) {
        const cancelled = error.code === plugin!.ErrorCode.PAYMENT_CANCELLED;
        return { ok: false, reason: cancelled ? 'cancelled' : 'failed' };
      }
      // the purchase itself arrives a moment after the order; a slow payment stays pending
      for (let waited = 0; waited < orderWaitMs && !owned(); waited += 100) await wait(100);
      return { ok: true, owned: owned(), pending: !owned() };
    },
    async restore() {
      const started = await start();
      if (!started.ok) return started;
      if (await plugin!.store.restorePurchases()) return { ok: false, reason: 'failed' };
      return { ok: true, owned: owned() };
    },
    price: () => product()?.pricing?.price ?? '',
    onOwnedChange: (fn) => {
      listeners.push(fn);
    },
  };
}
