import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Volume2, Activity } from 'lucide-react';
import type { PokemonLiveDetails } from '../services/pokeApi';
import type { AudioStatusUpdate } from '../services/audioEngine';
import type { ArtworkSource } from './CompanionCard';

interface StatusDrawerProps {
  details: PokemonLiveDetails;
  artworkSource: ArtworkSource;
  audioStatus: AudioStatusUpdate;
  onTestChime: () => void;
  onResetProgress: () => void;
}

export function StatusDrawer({
  details,
  artworkSource,
  audioStatus,
  onTestChime,
  onResetProgress,
}: StatusDrawerProps) {
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const apiLabel =
    details.fetchStatus === 'live'
      ? `Live (${details.latencyMs ?? 0}ms)`
      : details.fetchStatus === 'cached'
      ? 'Cached'
      : details.fetchStatus === 'loading'
      ? 'Loading…'
      : details.fetchStatus === 'fallback'
      ? `Fallback (${details.errorMessage ?? 'offline'})`
      : 'Static ready';

  const artworkLabel =
    artworkSource === 'official'
      ? 'Official artwork'
      : artworkSource === 'sprite'
      ? 'Front sprite fallback'
      : artworkSource === 'svg-fallback'
      ? 'Inline SVG fallback'
      : 'Loading…';

  return (
    <footer className="mx-auto max-w-6xl px-4 pb-8 pt-4 sm:px-6">
      <div className="rounded-2xl border border-[#e2e8f0] bg-white">
        <button
          type="button"
          onClick={() => {
            setOpen((prev) => !prev);
            setConfirmReset(false);
          }}
          aria-expanded={open}
          className="flex min-h-[48px] w-full items-center justify-between gap-4 px-4 py-3 text-left text-xs font-semibold text-[#475569] transition-colors hover:text-[#0f172a] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] rounded-2xl"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <Activity className="h-4 w-4 text-[#0284c7]" aria-hidden="true" />
            <span>API / Audio Status</span>
            <span aria-hidden="true" className="text-[#cbd5e1]">
              ·
            </span>
            <span className="font-mono font-normal text-[#64748b] hidden sm:inline">
              Shortcuts: A–Z · Arrows · Space · Esc · Shift+H/C
            </span>
          </span>
          {open ? (
            <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        {open && (
          <div className="border-t border-[#f1f5f9] px-4 py-4">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="font-semibold text-[#475569]">PokéAPI Metadata</dt>
                <dd className="mt-0.5 font-mono text-[#0f172a] tabular-nums">{apiLabel}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#475569]">Artwork Source</dt>
                <dd className="mt-0.5 font-mono text-[#0f172a]">{artworkLabel}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#475569]">Cry Audio</dt>
                <dd className="mt-0.5 font-mono text-[#0f172a] break-words">
                  {audioStatus.cryDetail}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#475569]">Web Speech API</dt>
                <dd className="mt-0.5 font-mono text-[#0f172a]">{audioStatus.speechSupport}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#475569]">Web Audio Context</dt>
                <dd className="mt-0.5 font-mono text-[#0f172a]">{audioStatus.webAudioState}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#475569]">Active Endpoint</dt>
                <dd className="mt-0.5 truncate font-mono text-[#475569]" title={details.cryUrl}>
                  #{details.id} · /pokemon/{details.id}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f5f9] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onTestChime}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#f1f5f9] px-3.5 py-2 text-xs font-bold text-[#0f172a] transition-colors hover:bg-[#e2e8f0] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#0284c7]" aria-hidden="true" />
                  <span>Test Chime</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2 text-xs font-bold text-[#be123C] transition-colors hover:bg-[#ffe4e6] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d48]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Stars</span>
                  </button>
                ) : (
                  <>
                    <span className="text-xs font-semibold text-[#be123C]">Clear all stars?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                      }}
                      className="min-h-[38px] rounded-xl bg-[#e11d48] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#be123c] whitespace-nowrap cursor-pointer"
                    >
                      Yes, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[38px] rounded-xl bg-[#f1f5f9] px-3 py-1.5 text-xs font-bold text-[#0f172a] hover:bg-[#e2e8f0] whitespace-nowrap cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
