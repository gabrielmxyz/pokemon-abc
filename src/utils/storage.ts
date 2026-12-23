import { ALPHABET_BY_LETTER, CRAYON_PALETTE } from '../data/pokemonAlphabet';

export interface LetterCompletion {
  upper: boolean;
  lower: boolean;
  bestCoverage: number;
}

export type StripMode = 'strip' | 'grid' | 'collapsed';

export interface AppProgressState {
  stars: Record<string, LetterCompletion>;
  lastLetter: string;
  crayonHex: string;
  stripMode: StripMode;
}

const STORAGE_KEY = 'pokeabc_progress_v1';

export const DEFAULT_PROGRESS: AppProgressState = {
  stars: {},
  lastLetter: 'A',
  crayonHex: CRAYON_PALETTE[0].hex,
  stripMode: 'strip',
};

export function loadProgress(): AppProgressState {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<AppProgressState>;

    const safeStars: Record<string, LetterCompletion> = {};
    if (parsed.stars && typeof parsed.stars === 'object') {
      for (const [key, val] of Object.entries(parsed.stars)) {
        const upperKey = key.toUpperCase();
        if (ALPHABET_BY_LETTER[upperKey] && val && typeof val === 'object') {
          safeStars[upperKey] = {
            upper: Boolean((val as LetterCompletion).upper),
            lower: Boolean((val as LetterCompletion).lower),
            bestCoverage:
              typeof (val as LetterCompletion).bestCoverage === 'number'
                ? Math.min(100, Math.max(0, (val as LetterCompletion).bestCoverage))
                : 0,
          };
        }
      }
    }

    const safeLetter =
      typeof parsed.lastLetter === 'string' && ALPHABET_BY_LETTER[parsed.lastLetter.toUpperCase()]
        ? parsed.lastLetter.toUpperCase()
        : 'A';

    const validCrayon = CRAYON_PALETTE.some((c) => c.hex === parsed.crayonHex)
      ? (parsed.crayonHex as string)
      : CRAYON_PALETTE[0].hex;

    const validStrip: StripMode =
      parsed.stripMode === 'strip' || parsed.stripMode === 'grid' || parsed.stripMode === 'collapsed'
        ? parsed.stripMode
        : 'strip';

    return {
      stars: safeStars,
      lastLetter: safeLetter,
      crayonHex: validCrayon,
      stripMode: validStrip,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(state: AppProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or privacy mode errors gracefully
  }
}

export function countCompletedLetters(stars: Record<string, LetterCompletion>): number {
  return Object.values(stars).filter((entry) => entry.upper || entry.lower).length;
}
