import { useTicker } from "@/hooks/useBackend";
import { useMemo } from "react";

interface TickerProps {
  className?: string;
}

// Fisher–Yates shuffle into a new array (does not mutate the input).
function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function Ticker({ className }: TickerProps) {
  const { data: entries = [] } = useTicker();

  // Reshuffle only when the entry set changes, so the order stays stable
  // across re-renders but is randomized on each page load.
  const shuffled = useMemo(() => shuffle(entries), [entries]);

  if (shuffled.length === 0) return null;

  // Duplicate twice for seamless loop
  const doubled = [...shuffled, ...shuffled];

  return (
    <div
      className={`relative overflow-hidden border-t border-accent bg-card py-2.5 ${className ?? ""}`}
    >
      <div className="flex whitespace-nowrap">
        <div className="animate-marquee flex shrink-0 items-center gap-8 text-sm text-primary">
          {doubled.map((entry, i) => (
            <span
              key={`${entry.id.toString()}-${i}`}
              className="flex items-center gap-3"
            >
              {i > 0 && <span className="text-accent">•</span>}
              {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Rich text content from trusted admin editor */}
              <span dangerouslySetInnerHTML={{ __html: entry.content }} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
