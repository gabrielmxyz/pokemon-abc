import { LayoutGrid, Star, ChevronUp } from 'lucide-react';
import type { StripMode } from '../utils/storage';

interface TopBarProps {
  completedCount: number;
  totalCount: number;
  stripMode: StripMode;
  onToggleGrid: () => void;
}

export function TopBar({
  completedCount,
  totalCount,
  stripMode,
  onToggleGrid,
}: TopBarProps) {
  const isGridOpen = stripMode === 'grid';

  return (
    <header className="sticky top-0 z-30 border-b border-[#e2e8f0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-2xl font-extrabold tracking-tight text-[#0f172a] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 rounded-lg"
        >
          Poké<span className="text-[#0284c7]">ABC</span>
        </a>

        {/* Zone 2: Quiet unboxed progress readout */}
        <div
          className="flex items-center gap-2 text-sm font-semibold text-[#475569] whitespace-nowrap shrink-0"
          aria-live="polite"
        >
          <Star
            className="h-4 w-4 text-[#f59e0b]"
            fill={completedCount > 0 ? '#f59e0b' : 'none'}
            aria-hidden="true"
          />
          <span>Stars</span>
          <span aria-hidden="true" className="text-[#cbd5e1]">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#0f172a]">
            {completedCount} / {totalCount}
          </span>
        </div>

        {/* Zone 3: Single primary toggle action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleGrid}
            aria-expanded={isGridOpen}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 ${
              isGridOpen
                ? 'bg-[#0284c7] text-white hover:bg-[#0369a1]'
                : 'bg-[#f1f5f9] text-[#0f172a] hover:bg-[#e2e8f0]'
            }`}
          >
            {isGridOpen ? (
              <>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                <span>Hide Grid</span>
              </>
            ) : (
              <>
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                <span>All Letters</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
