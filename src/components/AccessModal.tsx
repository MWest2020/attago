import { useState, type FormEvent } from 'react';
import { Check, ShieldCheck, Sparkles } from 'lucide-react';
import type { Access, AccessState } from '../access/access';
import { UI_COPY } from '../data/translations';
import type { Language } from '../types/calisthenics';
import { ModalShell } from './Modals';

interface AccessModalProps {
  state: AccessState;
  access: Access;
  lang: Language;
  onClose: () => void;
}

/** One line on where you stand, for the menu tile, the header and this screen. */
export function accessSummary({ status, daysLeft }: AccessState, lang: Language): string {
  const c = UI_COPY[lang].access;
  if (status === 'trial') return daysLeft === 1 ? c.lastDay : c.daysLeft.replace('{n}', String(daysLeft));
  return c[status];
}

/** The full version: buy it on Google Play, restore it, or enter a code. The price is Google Play's
 *  own, and nothing here names another place to pay (Google Play's payments policy). */
export function AccessModal({ state, access, lang, onClose }: AccessModalProps) {
  const m = UI_COPY[lang].modals;
  const c = UI_COPY[lang].access;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [codeText, setCodeText] = useState('');
  const { status, price } = state;

  /** One action at a time; its answer is the message. */
  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    setMessage('');
    setMessage(await action());
    setBusy(false);
  };
  const buy = () =>
    run(async () => {
      const result = await access.buy();
      if (result.ok === false) return c.errors[result.reason];
      return result.pending ? c.pending : c.thanks;
    });
  const restore = () =>
    run(async () => {
      const result = await access.restore();
      if (result.ok === false) return c.errors[result.reason];
      return result.owned ? c.restored : c.nothingToRestore;
    });
  const redeem = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const result = await access.redeem(codeText);
      return result.ok === false ? c.codeErrors[result.reason] : c.codeThanks;
    });
  };

  return (
    <ModalShell
      title={c.title}
      subtitle={status === 'web' ? undefined : accessSummary(state, lang)}
      onClose={onClose}
      closeLabel={m.close}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {status === 'web' && <p className="text-sm leading-relaxed">{c.webInfo}</p>}

        <ul className="space-y-2">
          {c.bullets.map((line) => (
            <li key={line} className="flex items-start gap-2 text-xs leading-relaxed">
              <Check className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678] shrink-0 mt-0.5" />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        {status === 'lifetime' && (
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="w-5 h-5 text-[#4A5D3F] dark:text-[#8AA678] shrink-0" />
            <span>{c.allOpen}</span>
          </div>
        )}

        {(status === 'trial' || status === 'expired') && (
          <>
            <button
              type="button"
              onClick={buy}
              disabled={busy}
              className="w-full h-12 rounded-lg bg-[#EA580C] hover:bg-[#F97316] disabled:opacity-60 text-white font-display text-lg font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{busy ? c.busy : price ? c.buyFor.replace('{price}', price) : c.buy}</span>
            </button>
            <button
              type="button"
              onClick={restore}
              disabled={busy}
              className="w-full h-11 rounded-lg border border-black/15 dark:border-white/15 disabled:opacity-60 text-xs font-bold cursor-pointer"
            >
              {c.restore}
            </button>
            <form onSubmit={redeem} className="space-y-2 pt-3 border-t border-black/10 dark:border-white/10">
              <label htmlFor="access-code" className="block text-xs font-semibold">
                {c.codeLabel}
              </label>
              <div className="flex gap-2">
                <input
                  id="access-code"
                  value={codeText}
                  onChange={(e) => setCodeText(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-white dark:bg-[#191D16] border border-black/15 dark:border-white/15 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy || !codeText.trim()}
                  className="h-11 px-4 rounded-lg bg-[#4A5D3F] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {c.codeSubmit}
                </button>
              </div>
            </form>
          </>
        )}

        <p role="status" className="text-xs leading-relaxed font-semibold empty:hidden">
          {message}
        </p>
      </div>
    </ModalShell>
  );
}
