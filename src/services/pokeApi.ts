import {
  CRY_AUDIO_URL,
  FRONT_SPRITE_URL,
  OFFICIAL_ARTWORK_URL,
  type PokemonAlphabetEntry,
} from '../data/pokemonAlphabet';

export type FetchStatus = 'idle' | 'loading' | 'live' | 'cached' | 'fallback';

export interface PokemonLiveDetails {
  id: number;
  name: string;
  types: string[];
  officialArtworkUrl: string;
  spriteUrl: string;
  cryUrl: string;
  heightDm?: number;
  weightHg?: number;
  fetchStatus: FetchStatus;
  latencyMs: number | null;
  errorMessage: string | null;
}

const detailsCache = new Map<number, PokemonLiveDetails>();

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function buildStaticDetails(
  entry: PokemonAlphabetEntry,
  fetchStatus: FetchStatus = 'idle',
  errorMessage: string | null = null,
  latencyMs: number | null = null
): PokemonLiveDetails {
  return {
    id: entry.id,
    name: entry.name,
    types: [entry.primaryType],
    officialArtworkUrl: OFFICIAL_ARTWORK_URL(entry.id),
    spriteUrl: FRONT_SPRITE_URL(entry.id),
    cryUrl: CRY_AUDIO_URL(entry.id),
    fetchStatus,
    latencyMs,
    errorMessage,
  };
}

export async function fetchPokemonDetails(
  entry: PokemonAlphabetEntry
): Promise<PokemonLiveDetails> {
  const existing = detailsCache.get(entry.id);
  if (existing) {
    return { ...existing, fetchStatus: 'cached' };
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6000);
  const start = performance.now();

  try {
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${entry.id}`, {
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = await response.json();
    const latencyMs = Math.round(performance.now() - start);

    const official =
      json?.sprites?.other?.['official-artwork']?.front_default ||
      OFFICIAL_ARTWORK_URL(entry.id);
    const sprite = json?.sprites?.front_default || FRONT_SPRITE_URL(entry.id);
    const cry = json?.cries?.latest || CRY_AUDIO_URL(entry.id);
    const types: string[] = Array.isArray(json?.types)
      ? json.types
          .map((t: { type?: { name?: string } }) => capitalize(t?.type?.name || ''))
          .filter(Boolean)
      : [entry.primaryType];

    const live: PokemonLiveDetails = {
      id: entry.id,
      name: entry.name,
      types: types.length > 0 ? types : [entry.primaryType],
      officialArtworkUrl: official,
      spriteUrl: sprite,
      cryUrl: cry,
      heightDm: typeof json?.height === 'number' ? json.height : undefined,
      weightHg: typeof json?.weight === 'number' ? json.weight : undefined,
      fetchStatus: 'live',
      latencyMs,
      errorMessage: null,
    };

    detailsCache.set(entry.id, live);
    return live;
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const message =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Request timed out'
          : err.message
        : 'Network unavailable';
    return buildStaticDetails(entry, 'fallback', message, latencyMs);
  } finally {
    window.clearTimeout(timeout);
  }
}
