import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Star } from 'lucide-react';
import { POKEMON_ALPHABET } from '../data/pokemonAlphabet';
import type { LetterCompletion, StripMode } from '../utils/storage';

interface AlphabetStripProps {
  activeLetter: string;
  stars: Record<string, LetterCompletion>;
  stripMode: StripMode;
  onSelectLetter: (letter: string) => void;
  onChangeStripMode: (mode: StripMode) => void;
}

export function AlphabetStrip({
  activeLetter,
  stars,
  stripMode,
  onSelectLetter,
  onChangeStripMode,
}: AlphabetStripProps) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (stripMode === 'strip' && activeRef.current) {
      activeRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeLetter, stripMode]);

  if (stripMode === 'collapsed') {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-6">
        <button
          type="button"
          onClick={() => onChangeStripMode('strip')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#475569] transition-colors hover:border-[#cbd5e1] hover:text-[#0f172a] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
          <span>Show A–Z Strip</span>
          <span aria-hidden="true" className="text-[#cbd5e1]">
            ·
          </span>
          <span className="font-display font-bold text-[#0f172a]">Letter {activeLetter}</span>
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Alphabet letter selector"
      className="mx-auto max-w-6xl px-4 pt-3 sm:px-6"
    >
      <div className="rounded-2xl border border-[#e2e8f0] bg-white p-3 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569]">
            <span className="font-display text-sm font-bold text-[#0f172a]">
              {stripMode === 'grid' ? 'All 26 Letters' : 'Jump to a Letter'}
            </span>
            <span aria-hidden="true" className="text-[#cbd5e1]">
              ·
            </span>
            <span>Tap a star-ready tile</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onChangeStripMode(stripMode === 'grid' ? 'strip' : 'grid')}
              className="min-h-[36px] rounded-lg px-2.5 text-xs font-semibold text-[#0284c7] transition-colors hover:bg-[#f0f9ff] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
            >
              {stripMode === 'grid' ? 'Compact Strip' : 'Expand Grid'}
            </button>
            <button
              type="button"
              onClick={() => onChangeStripMode('collapsed')}
              aria-label="Collapse alphabet strip"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#f1f5f9] hover:text-[#0f172a] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
            >
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Collapse</span>
            </button>
          </div>
        </div>

        {stripMode === 'strip' ? (
          <div
            className="strip-scroll flex items-center gap-2 overflow-x-auto pb-1.5"
            role="tablist"
            aria-label="Letters A through Z"
          >
            {POKEMON_ALPHABET.map((entry) => {
              const isActive = entry.letter === activeLetter;
              const completion = stars[entry.letter];
              const hasAnyStar = Boolean(completion?.upper || completion?.lower);
              const hasBothStars = Boolean(completion?.upper && completion?.lower);

              return (
                <button
                  key={entry.letter}
                  ref={isActive ? activeRef : null}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={
                    hasAnyStar
                      ? `Letter ${entry.letter} for ${entry.name}${
                          hasBothStars
                            ? ', uppercase and lowercase completed'
                            : ', star earned'
                        }`
                      : `Letter ${entry.letter}, Pokémon hidden`
                  }
                  onClick={() => onSelectLetter(entry.letter)}
                  className={`relative flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-xl border text-lg font-display font-extrabold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-1 ${
                    isActive
                      ? 'border-[#0284c7] bg-[#0284c7] text-white shadow-sm'
                      : hasAnyStar
                      ? 'border-[#fde68a] bg-[#fffbeb] text-[#0f172a] hover:border-[#f59e0b]'
                      : 'border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a] hover:border-[#94a3b8] hover:bg-white'
                  }`}
                >
                  <span className="leading-none">{entry.letter}</span>
                  {hasAnyStar && (
                    <span className="mt-0.5 flex items-center gap-0.5" aria-hidden="true">
                      <Star
                        className={`h-3 w-3 ${isActive ? 'text-[#fde047]' : 'text-[#f59e0b]'}`}
                        fill="currentColor"
                      />
                      {hasBothStars && (
                        <Star
                          className={`h-3 w-3 ${isActive ? 'text-[#fde047]' : 'text-[#f59e0b]'}`}
                          fill="currentColor"
                        />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 md:grid-cols-9 lg:grid-cols-13"
            role="tablist"
            aria-label="Letters A through Z grid"
          >
            {POKEMON_ALPHABET.map((entry) => {
              const isActive = entry.letter === activeLetter;
              const completion = stars[entry.letter];
              const hasAnyStar = Boolean(completion?.upper || completion?.lower);
              const hasBothStars = Boolean(completion?.upper && completion?.lower);

              return (
                <button
                  key={entry.letter}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={
                    hasAnyStar
                      ? `Letter ${entry.letter} for ${entry.name}${
                          hasBothStars
                            ? ', uppercase and lowercase completed'
                            : ', star earned'
                        }`
                      : `Letter ${entry.letter}, Pokémon hidden`
                  }
                  onClick={() => {
                    onSelectLetter(entry.letter);
                    onChangeStripMode('strip');
                  }}
                  className={`relative flex min-h-[68px] flex-col items-center justify-center rounded-xl border px-1.5 py-2 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-1 ${
                    isActive
                      ? 'border-[#0284c7] bg-[#0284c7] text-white shadow-sm'
                      : hasAnyStar
                      ? 'border-[#fde68a] bg-[#fffbeb] text-[#0f172a] hover:border-[#f59e0b]'
                      : 'border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a] hover:border-[#94a3b8] hover:bg-white'
                  }`}
                >
                  <span className="font-display text-2xl font-extrabold leading-none">
                    {entry.letter}
                  </span>
                  <span
                    className={`mt-1 max-w-full truncate text-[11px] font-semibold ${
                      isActive ? 'text-sky-100' : 'text-[#475569]'
                    }`}
                  >
                    {hasAnyStar ? entry.name : '???'}
                  </span>
                  {hasAnyStar && (
                    <span className="absolute right-1.5 top-1.5 flex items-center" aria-hidden="true">
                      <Star
                        className={`h-3 w-3 ${isActive ? 'text-[#fde047]' : 'text-[#f59e0b]'}`}
                        fill="currentColor"
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
