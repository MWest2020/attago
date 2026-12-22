// The Android app with a fake Google Play, for tests/smoke.mjs (page.addInitScript(fakePlay, options)):
// Capacitor says "android" and window.CdvPurchase answers like cordova-plugin-purchase.
// options: { order: 'ok' | 'cancel' }. What the account bought survives a reload (localStorage).
export function fakePlay({ order = 'ok' } = {}) {
  window.CapacitorCustomPlatform = { name: 'android', plugins: { SystemBars: { setStyle: async () => {} } } };
  const calls = (window.__play = { finished: 0 });
  const owned = () => localStorage.getItem('__play_owned') === '1';
  const on = {};
  const events = {
    approved: (fn) => ((on.approved = fn), events),
    finished: (fn) => ((on.finished = fn), events),
    receiptUpdated: () => events,
  };
  let ready = false;
  const store = {
    register: ([product]) => (calls.product = product),
    when: () => events,
    initialize: async () => void (ready = true),
    update: async () => {},
    owned: () => ready && owned(),
    get: () => (ready ? { pricing: { price: '€ 1,00' }, getOffer: () => ({}) } : undefined),
    order: async () => {
      if (order === 'cancel') return { code: 6777006 };
      setTimeout(() => on.approved({
        finish() {
          calls.finished++;
          localStorage.setItem('__play_owned', '1');
          on.finished();
        },
      }), 200);
    },
    restorePurchases: async () => {},
  };
  window.CdvPurchase = {
    store,
    Platform: { GOOGLE_PLAY: 'android-playstore' },
    ProductType: { NON_CONSUMABLE: 'non consumable' },
    LogLevel: { WARNING: 2 },
    ErrorCode: { PAYMENT_CANCELLED: 6777006 },
  };
}
