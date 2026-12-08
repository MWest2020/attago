import type { ReactNode } from 'react';

interface PhoneFrameProps {
  children: ReactNode;
  highlighted?: boolean;
  maxWidthClass?: string;
}

export function PhoneFrame({
  children,
  highlighted = false,
  maxWidthClass = 'max-w-[338px]',
}: PhoneFrameProps) {
  // Below the sm breakpoint (a real phone, the APK) the app fills the screen: no bezel, no mock
  // status bar or home indicator. From sm up it is the phone mock-up of the showcase.
  return (
    <div
      className={`relative w-full h-full max-h-[650px] ${maxWidthClass} rounded-[36px] bg-[#171915] dark:bg-[#0C0D0B] p-[8px] shadow-[0_24px_56px_rgba(0,0,0,0.65)] ring-1 transition-all duration-200 flex flex-col max-sm:max-h-none max-sm:max-w-none max-sm:rounded-none max-sm:p-0 max-sm:shadow-none max-sm:ring-0 ${
        highlighted
          ? 'ring-[#EA580C]/80 shadow-[0_26px_60px_rgba(0,0,0,0.75),0_0_0_1px_rgba(234,88,12,0.45)]'
          : 'ring-black/25 dark:ring-white/15'
      }`}
    >
      {/* Hardware buttons */}
      <div
        aria-hidden="true"
        className="max-sm:hidden absolute -left-[2px] top-20 h-7 w-[2px] rounded-l bg-[#2D312A]"
      />
      <div
        aria-hidden="true"
        className="max-sm:hidden absolute -left-[2px] top-32 h-11 w-[2px] rounded-l bg-[#2D312A]"
      />
      <div
        aria-hidden="true"
        className="max-sm:hidden absolute -right-[2px] top-24 h-12 w-[2px] rounded-r bg-[#2D312A]"
      />

      {/* Inner Display */}
      <div className="relative flex-1 min-h-0 flex flex-col w-full overflow-hidden rounded-[29px] bg-[#F5F6F2] dark:bg-[#10120F] text-[#141712] dark:text-[#F3F4F0] ring-1 ring-black/10 dark:ring-white/[0.06] max-sm:rounded-none max-sm:ring-0">
        {/* Status bar */}
        <div className="max-sm:hidden flex items-center justify-between px-5 pt-2.5 pb-1.5 shrink-0 select-none">
          <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[#2A3026] dark:text-[#D8DDD2]">
            09:41
          </span>
          <div className="h-[16px] w-[70px] rounded-full bg-[#111310] dark:bg-[#070807]" />
          <div className="flex items-center gap-1.5 text-[#2A3026] dark:text-[#D8DDD2]">
            <svg
              className="h-2.5 w-3"
              viewBox="0 0 16 11"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="0" y="7" width="2.5" height="4" rx="0.6" />
              <rect x="4" y="5" width="2.5" height="6" rx="0.6" />
              <rect x="8" y="2.5" width="2.5" height="8.5" rx="0.6" />
              <rect x="12" y="0" width="2.5" height="11" rx="0.6" />
            </svg>
            <div className="h-[9px] w-[16px] rounded-[2px] border border-current p-[1.5px]">
              <div className="h-full w-[78%] rounded-[1px] bg-[#4A5D3F] dark:bg-[#8AA678]" />
            </div>
          </div>
        </div>

        {/* Zero-Scroll Screen Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>

        {/* Home Indicator */}
        <div className="max-sm:hidden flex justify-center py-1.5 shrink-0">
          <div className="h-1 w-20 rounded-full bg-black/20 dark:bg-white/20" />
        </div>
      </div>
    </div>
  );
}
