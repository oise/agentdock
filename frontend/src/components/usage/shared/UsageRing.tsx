import { usageColorClassName } from './quotaVisuals';

const symbols = {
  // An hourglass: quotas renew over a time window.
  quota: <path d="M5.6 4.6h4.8L5.6 11.4h4.8z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />,
  // Lines of text: the conversation filling the context window.
  context: <path d="M5.2 6h5.6M5.2 8h5.6M5.2 10h3.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />,
};

/** The usage filling a ring in the colors of its bars; the symbol tells what is used. */
export function UsageRing({ percent, kind }: { percent: number; kind: keyof typeof symbols }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.8" className="opacity-25" />
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.8" pathLength={100} className={usageColorClassName(percent, kind)}
        strokeDasharray={`${Math.max(0, Math.min(100, percent))} 100`} strokeLinecap="round" transform="rotate(-90 8 8)" />
      {symbols[kind]}
    </svg>
  );
}
