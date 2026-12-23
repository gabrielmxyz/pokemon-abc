import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Music,
  Volume2,
  Sparkles,
} from 'lucide-react';
import type { PokemonAlphabetEntry } from '../data/pokemonAlphabet';
import type { PokemonLiveDetails } from '../services/pokeApi';

export type ArtworkSource = 'loading' | 'official' | 'sprite' | 'svg-fallback';

interface CompanionCardProps {
  entry: PokemonAlphabetEntry;
  details: PokemonLiveDetails;
  isRevealed: boolean;
  isWiggling: boolean;
  isSpeaking: boolean;
  isPlayingCry: boolean;
  canGoPrev: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onHearLetter: () => void;
  onHearCry: () => void;
  onArtworkSourceChange: (source: ArtworkSource) => void;
}

export function CompanionCard({
  entry,
  details,
  isRevealed,
  isWiggling,
  isSpeaking,
  isPlayingCry,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
  onHearLetter,
  onHearCry,
  onArtworkSourceChange,
}: CompanionCardProps) {
  const [tier, setTier] = useState<'official' | 'sprite' | 'svg-fallback'>('official');
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setTier('official');
    onArtworkSourceChange('loading');
  }, [entry.id, onArtworkSourceChange]);

  const activeSrc =
    tier === 'official'
      ? details.officialArtworkUrl
      : tier === 'sprite'
      ? details.spriteUrl
      : '';

  const loaded = tier !== 'svg-fallback' && Boolean(activeSrc) && loadedSrc === activeSrc;

  useEffect(() => {
    const img = imgRef.current;
    if (tier !== 'svg-fallback' && activeSrc && img && img.complete && img.naturalWidth > 0) {
      setLoadedSrc(activeSrc);
      onArtworkSourceChange(tier);
    }
  }, [activeSrc, tier, onArtworkSourceChange]);

  const paddedId = String(entry.id).padStart(3, '0');
  const typeText = details.types.length > 0 ? details.types.join(' / ') : entry.primaryType;

  return (
    <aside
      aria-label={isRevealed ? `${entry.letter} is for ${entry.name}` : `Mystery Pokémon for letter ${entry.letter}`}
      className="flex h-full flex-col justify-between rounded-3xl border border-[#e2e8f0] bg-white p-5 sm:p-6"
    >
      {/* Header & Unboxed Metadata */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#475569]">
              <span className="font-mono tabular-nums">{isRevealed ? `#${paddedId}` : '#???'}</span>
              <span aria-hidden="true" className="mx-1.5 text-[#cbd5e1]">
                ·
              </span>
              <span>{isRevealed ? typeText : 'Hidden Pokémon'}</span>
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#0f172a]">
              {isRevealed ? entry.name : '???'}
            </h2>
            <p className="mt-0.5 text-sm font-medium text-[#475569]">
              {isRevealed ? (
                <>
                  “{entry.soundHint}”
                  <span aria-hidden="true" className="mx-1.5 text-[#cbd5e1]">
                    ·
                  </span>
                  <span>{entry.funWord}</span>
                </>
              ) : (
                <span>Finish tracing {entry.letter} to reveal!</span>
              )}
            </p>
          </div>
          <span
            className="font-display text-5xl font-extrabold leading-none select-none"
            style={{ color: entry.accentHex }}
            aria-hidden="true"
          >
            {entry.letter}
            <span className="text-4xl opacity-65">{entry.letter.toLowerCase()}</span>
          </span>
        </div>

        {/* Artwork Stage with multi-tier fallback */}
        <div
          className="relative mt-5 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl transition-colors duration-200"
          style={{ backgroundColor: isRevealed ? entry.softBgHex : '#f1f5f9' }}
        >
          {!loaded && tier !== 'svg-fallback' && (
            <div
              className="absolute inset-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="h-24 w-24 animate-pulse rounded-full bg-white/70" />
            </div>
          )}

          {tier !== 'svg-fallback' ? (
            <img
              ref={imgRef}
              key={`${entry.id}-${tier}`}
              src={activeSrc}
              alt={isRevealed ? `${entry.name} official illustration` : `Hidden Pokémon for letter ${entry.letter}`}
              referrerPolicy="no-referrer"
              onLoad={() => {
                setLoadedSrc(activeSrc);
                onArtworkSourceChange(tier);
              }}
              onError={() => {
                setLoadedSrc(null);
                if (tier === 'official') {
                  setTier('sprite');
                } else {
                  setTier('svg-fallback');
                  onArtworkSourceChange('svg-fallback');
                }
              }}
              className={`h-[86%] w-[86%] object-contain select-none transition-all duration-300 ${
                !loaded
                  ? 'opacity-0'
                  : isRevealed
                  ? 'opacity-100'
                  : 'opacity-0 scale-95'
              } ${isRevealed && isWiggling ? 'animate-poke-wiggle' : ''}`}
              style={tier === 'sprite' ? { imageRendering: 'pixelated' } : undefined}
              draggable={false}
            />
          ) : (
            <div
              className={`flex flex-col items-center justify-center gap-2 text-center p-4 transition-opacity duration-300 ${
                isRevealed ? 'opacity-100' : 'opacity-0'
              } ${isRevealed && isWiggling ? 'animate-poke-wiggle' : ''}`}
            >
              <svg
                viewBox="0 0 120 120"
                className="h-32 w-32"
                role="img"
                aria-label={`${entry.name} emblem for letter ${entry.letter}`}
              >
                <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke={entry.accentHex} strokeWidth="6" />
                <path
                  d="M8 60 A52 52 0 0 1 112 60 Z"
                  fill={entry.accentHex}
                  fillOpacity="0.18"
                />
                <line x1="8" y1="60" x2="112" y2="60" stroke={entry.accentHex} strokeWidth="5" />
                <circle cx="60" cy="60" r="24" fill="#FFFFFF" stroke={entry.accentHex} strokeWidth="5" />
                <text
                  x="60"
                  y="70"
                  textAnchor="middle"
                  fontFamily="Outfit, sans-serif"
                  fontSize="30"
                  fontWeight="800"
                  fill={entry.accentHex}
                >
                  {entry.letter}
                </text>
              </svg>
              <span className="text-sm font-semibold text-[#475569]">
                {entry.name} (offline emblem)
              </span>
            </div>
          )}

          {!isRevealed && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 select-none"
              aria-hidden="true"
            >
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed border-[#cbd5e1] bg-white/80 shadow-sm">
                <span className="font-display text-5xl font-extrabold text-[#94a3b8]">?</span>
              </div>
              <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-[#64748b]">
                Complete {entry.letter} to unlock
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Audio Buttons & Navigation */}
      <div className="mt-5 flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onHearLetter}
            className={`inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-bold text-white transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 active:scale-[0.98] ${
              isSpeaking
                ? 'bg-[#0369a1] shadow-inner'
                : 'bg-[#0284c7] hover:bg-[#0369a1]'
            }`}
          >
            <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Hear Letter</span>
          </button>

          <button
            type="button"
            onClick={onHearCry}
            disabled={!isRevealed}
            className={`inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-base font-bold transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
              isPlayingCry
                ? 'border-[#f59e0b] bg-[#fffbeb] text-[#92400e] cursor-pointer'
                : isRevealed
                ? 'border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a] hover:border-[#0284c7] hover:bg-[#f0f9ff] cursor-pointer'
                : 'border-[#e2e8f0] bg-[#f8fafc] text-[#64748b]'
            }`}
          >
            {!isRevealed ? (
              <Lock className="h-4 w-4 shrink-0 text-[#94a3b8]" aria-hidden="true" />
            ) : isPlayingCry ? (
              <Sparkles className="h-5 w-5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
            ) : (
              <Music className="h-5 w-5 shrink-0 text-[#0284c7]" aria-hidden="true" />
            )}
            <span>Hear Cry</span>
          </button>
        </div>

        <p className="text-center text-sm font-medium text-[#475569]">
          {isRevealed ? (
            <>
              <strong className="font-bold text-[#0f172a]">{entry.letter}</strong> is for{' '}
              <strong className="font-bold text-[#0f172a]">{entry.name}</strong>
            </>
          ) : (
            <>
              Trace <strong className="font-bold text-[#0f172a]">{entry.letter}</strong> to reveal its Pokémon!
            </>
          )}
        </p>

        {/* Prev / Next Letter Navigation */}
        <div className="mt-1 grid grid-cols-2 gap-3 border-t border-[#f1f5f9] pt-4">
          <button
            type="button"
            onClick={onPrev}
            disabled={!canGoPrev}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#f1f5f9] px-4 py-2 text-sm font-bold text-[#0f172a] transition-colors hover:bg-[#e2e8f0] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
          >
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!canGoNext}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
          >
            <span>Next Letter</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
