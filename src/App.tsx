import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_LETTERS,
  ALPHABET_BY_LETTER,
  POKEMON_ALPHABET,
} from './data/pokemonAlphabet';
import {
  buildStaticDetails,
  fetchPokemonDetails,
  type PokemonLiveDetails,
} from './services/pokeApi';
import { soundController, type AudioStatusUpdate } from './services/audioEngine';
import {
  DEFAULT_PROGRESS,
  countCompletedLetters,
  loadProgress,
  saveProgress,
  type AppProgressState,
  type StripMode,
} from './utils/storage';
import { TopBar } from './components/TopBar';
import { AlphabetStrip } from './components/AlphabetStrip';
import { TracingCanvas } from './components/TracingCanvas';
import { CompanionCard, type ArtworkSource } from './components/CompanionCard';
import { StatusDrawer } from './components/StatusDrawer';

export default function App() {
  const [progress, setProgress] = useState<AppProgressState>(() => loadProgress());
  const [isUppercase, setIsUppercase] = useState<boolean>(true);
  const [details, setDetails] = useState<PokemonLiveDetails>(() =>
    buildStaticDetails(ALPHABET_BY_LETTER[loadProgress().lastLetter] ?? POKEMON_ALPHABET[0], 'loading')
  );
  const [artworkSource, setArtworkSource] = useState<ArtworkSource>('loading');
  const [isWiggling, setIsWiggling] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isPlayingCry, setIsPlayingCry] = useState<boolean>(false);
  const [hintTrigger, setHintTrigger] = useState<number>(0);
  const [clearTrigger, setClearTrigger] = useState<number>(0);
  const [audioStatus, setAudioStatus] = useState<AudioStatusUpdate>(() => ({
    cryStatus: 'idle',
    cryDetail: 'Ready to play Pokémon cry',
    speechSupport: soundController.isSpeechSupported() ? 'available' : 'unavailable',
    webAudioState: soundController.getWebAudioState(),
  }));

  const wiggleTimerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);

  const activeLetter = progress.lastLetter;
  const entry = useMemo(
    () => ALPHABET_BY_LETTER[activeLetter] ?? POKEMON_ALPHABET[0],
    [activeLetter]
  );
  const currentIndex = ALL_LETTERS.indexOf(entry.letter);
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < ALL_LETTERS.length - 1;
  const completedCount = useMemo(() => countCompletedLetters(progress.stars), [progress.stars]);
  const letterProgress = progress.stars[entry.letter] ?? {
    upper: false,
    lower: false,
    bestCoverage: 0,
  };
  const isPokemonRevealed = letterProgress.upper || letterProgress.lower;

  // Persist progress whenever it updates
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Wire audio engine status updates into the debug drawer
  useEffect(() => {
    soundController.setStatusListener((update) => {
      setAudioStatus((prev) => ({ ...prev, ...update }));
    });
    return () => {
      soundController.stopAll();
      if (wiggleTimerRef.current) window.clearTimeout(wiggleTimerRef.current);
      if (speakTimerRef.current) window.clearTimeout(speakTimerRef.current);
    };
  }, []);

  // Lazily fetch PokéAPI details for the selected letter
  useEffect(() => {
    let cancelled = false;
    setDetails(buildStaticDetails(entry, 'loading'));

    void fetchPokemonDetails(entry).then((result) => {
      if (!cancelled) {
        setDetails(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [entry]);

  const triggerWiggle = useCallback(() => {
    setIsWiggling(false);
    window.requestAnimationFrame(() => {
      setIsWiggling(true);
      if (wiggleTimerRef.current) window.clearTimeout(wiggleTimerRef.current);
      wiggleTimerRef.current = window.setTimeout(() => setIsWiggling(false), 620);
    });
  }, []);

  const handleSelectLetter = useCallback((letter: string) => {
    const upper = letter.toUpperCase();
    if (!ALPHABET_BY_LETTER[upper]) return;
    soundController.stopAll();
    soundController.playTapTone(540);
    setProgress((prev) => ({ ...prev, lastLetter: upper }));
  }, []);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      handleSelectLetter(ALL_LETTERS[currentIndex - 1]);
    }
  }, [currentIndex, handleSelectLetter]);

  const handleNext = useCallback(() => {
    if (currentIndex < ALL_LETTERS.length - 1) {
      handleSelectLetter(ALL_LETTERS[currentIndex + 1]);
    }
  }, [currentIndex, handleSelectLetter]);

  const handleHearLetter = useCallback(() => {
    setIsSpeaking(true);
    triggerWiggle();
    soundController.speakText(
      isPokemonRevealed ? `${entry.letter} is for ${entry.name}` : `Letter ${entry.letter}`
    );
    if (speakTimerRef.current) window.clearTimeout(speakTimerRef.current);
    speakTimerRef.current = window.setTimeout(() => setIsSpeaking(false), 1200);
  }, [entry.letter, entry.name, isPokemonRevealed, triggerWiggle]);

  const handleHearCry = useCallback(async () => {
    setIsPlayingCry(true);
    triggerWiggle();
    try {
      await soundController.playPokemonCry(details.cryUrl, entry.name, entry.letter);
    } finally {
      window.setTimeout(() => setIsPlayingCry(false), 650);
    }
  }, [details.cryUrl, entry.letter, entry.name, triggerWiggle]);

  const handleCompleteCase = useCallback(
    (coverage: number) => {
      soundController.playCelebrationChime();
      triggerWiggle();
      setProgress((prev) => {
        const existing = prev.stars[entry.letter] ?? {
          upper: false,
          lower: false,
          bestCoverage: 0,
        };
        return {
          ...prev,
          stars: {
            ...prev.stars,
            [entry.letter]: {
              upper: isUppercase ? true : existing.upper,
              lower: !isUppercase ? true : existing.lower,
              bestCoverage: Math.max(existing.bestCoverage, coverage),
            },
          },
        };
      });
    },
    [entry.letter, isUppercase, triggerWiggle]
  );

  const handleSelectCrayon = useCallback((hex: string) => {
    soundController.playTapTone(620);
    setProgress((prev) => ({ ...prev, crayonHex: hex }));
  }, []);

  const handleChangeStripMode = useCallback((stripMode: StripMode) => {
    setProgress((prev) => ({ ...prev, stripMode }));
  }, []);

  const handleToggleGrid = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      stripMode: prev.stripMode === 'grid' ? 'strip' : 'grid',
    }));
  }, []);

  const handleResetProgress = useCallback(() => {
    soundController.playTapTone(360);
    setProgress((prev) => ({
      ...DEFAULT_PROGRESS,
      crayonHex: prev.crayonHex,
      stripMode: prev.stripMode,
    }));
  }, []);

  const handleTestChime = useCallback(() => {
    soundController.playCelebrationChime();
  }, []);

  const handleArtworkSourceChange = useCallback((source: ArtworkSource) => {
    setArtworkSource(source);
  }, []);

  // Keyboard shortcuts: Arrows (Prev/Next), A-Z (jump), Space (Hear Letter), Shift+H (Hint), Shift+C / Esc (Clear)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        handleHearLetter();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setClearTrigger((n) => n + 1);
        return;
      }

      const lower = e.key.toLowerCase();
      if (e.shiftKey) {
        if (lower === 'c') {
          e.preventDefault();
          setClearTrigger((n) => n + 1);
        } else if (lower === 'h') {
          e.preventDefault();
          setHintTrigger((n) => n + 1);
        }
        return;
      }

      if (lower.length === 1 && lower >= 'a' && lower <= 'z') {
        handleSelectLetter(lower.toUpperCase());
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleHearLetter, handleNext, handlePrev, handleSelectLetter]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <TopBar
        completedCount={completedCount}
        totalCount={POKEMON_ALPHABET.length}
        stripMode={progress.stripMode}
        onToggleGrid={handleToggleGrid}
      />

      <AlphabetStrip
        activeLetter={entry.letter}
        stars={progress.stars}
        stripMode={progress.stripMode}
        onSelectLetter={handleSelectLetter}
        onChangeStripMode={handleChangeStripMode}
      />

      <main
        id="studio"
        className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-5"
      >
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Dominant Interactive Stage: Tracing Canvas Pad */}
          <div className="lg:col-span-7 xl:col-span-8">
            <TracingCanvas
              entry={entry}
              isUppercase={isUppercase}
              isCaseComplete={isUppercase ? letterProgress.upper : letterProgress.lower}
              upperDone={letterProgress.upper}
              lowerDone={letterProgress.lower}
              selectedCrayon={progress.crayonHex}
              hintTrigger={hintTrigger}
              clearTrigger={clearTrigger}
              canGoNext={canGoNext}
              onCaseChange={(upper) => {
                soundController.playTapTone(upper ? 580 : 480);
                setIsUppercase(upper);
              }}
              onSelectCrayon={handleSelectCrayon}
              onCompleteCase={handleCompleteCase}
              onNextLetter={handleNext}
            />
          </div>

          {/* Companion Showcase & Audio Deck */}
          <div className="lg:col-span-5 xl:col-span-4">
            <CompanionCard
              entry={entry}
              details={details}
              isRevealed={isPokemonRevealed}
              isWiggling={isWiggling}
              isSpeaking={isSpeaking}
              isPlayingCry={isPlayingCry}
              canGoPrev={canGoPrev}
              canGoNext={canGoNext}
              onPrev={handlePrev}
              onNext={handleNext}
              onHearLetter={handleHearLetter}
              onHearCry={handleHearCry}
              onArtworkSourceChange={handleArtworkSourceChange}
            />
          </div>
        </div>
      </main>

      <StatusDrawer
        details={details}
        artworkSource={artworkSource}
        audioStatus={audioStatus}
        onTestChime={handleTestChime}
        onResetProgress={handleResetProgress}
      />
    </div>
  );
}
