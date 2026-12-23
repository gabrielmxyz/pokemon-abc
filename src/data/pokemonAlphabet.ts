export interface PokemonAlphabetEntry {
  letter: string;
  id: number;
  slug: string;
  name: string;
  primaryType: string;
  accentHex: string;
  softBgHex: string;
  soundHint: string;
  funWord: string;
}

export interface CrayonOption {
  id: string;
  label: string;
  hex: string;
  darkHex: string;
}

export const CRAYON_PALETTE: CrayonOption[] = [
  { id: 'cobalt', label: 'Cobalt Blue', hex: '#2563EB', darkHex: '#1D4ED8' },
  { id: 'berry', label: 'Berry Red', hex: '#E11D48', darkHex: '#BE123C' },
  { id: 'marigold', label: 'Marigold Gold', hex: '#F59E0B', darkHex: '#D97706' },
  { id: 'leaf', label: 'Leaf Green', hex: '#10B981', darkHex: '#059669' },
  { id: 'tangerine', label: 'Tangerine', hex: '#F97316', darkHex: '#EA580C' },
  { id: 'grape', label: 'Grape Purple', hex: '#7C3AED', darkHex: '#6D28D9' },
];

export const OFFICIAL_ARTWORK_URL = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

export const FRONT_SPRITE_URL = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

export const CRY_AUDIO_URL = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;

export const POKEMON_ALPHABET: PokemonAlphabetEntry[] = [
  { letter: 'A', id: 63, slug: 'abra', name: 'Abra', primaryType: 'Psychic', accentHex: '#DB2777', softBgHex: '#FDF2F8', soundHint: 'ah-bruh', funWord: 'Sleepy fox pal' },
  { letter: 'B', id: 1, slug: 'bulbasaur', name: 'Bulbasaur', primaryType: 'Grass', accentHex: '#059669', softBgHex: '#ECFDF5', soundHint: 'bul-buh-sor', funWord: 'Little seed buddy' },
  { letter: 'C', id: 4, slug: 'charmander', name: 'Charmander', primaryType: 'Fire', accentHex: '#EA580C', softBgHex: '#FFF7ED', soundHint: 'char-man-der', funWord: 'Warm tail flame' },
  { letter: 'D', id: 702, slug: 'dedenne', name: 'Dedenne', primaryType: 'Electric', accentHex: '#D97706', softBgHex: '#FFFBEB', soundHint: 'deh-deh-nay', funWord: 'Happy cheek sparks' },
  { letter: 'E', id: 133, slug: 'eevee', name: 'Eevee', primaryType: 'Normal', accentHex: '#B45309', softBgHex: '#FEF3C7', soundHint: 'ee-vee', funWord: 'Fluffy brown ears' },
  { letter: 'F', id: 653, slug: 'fennekin', name: 'Fennekin', primaryType: 'Fire', accentHex: '#DC2626', softBgHex: '#FEF2F2', soundHint: 'fen-uh-kin', funWord: 'Big warm ears' },
  { letter: 'G', id: 58, slug: 'growlithe', name: 'Growlithe', primaryType: 'Fire', accentHex: '#EA580C', softBgHex: '#FFF7ED', soundHint: 'grow-lith', funWord: 'Brave fire pup' },
  { letter: 'H', id: 163, slug: 'hoothoot', name: 'Hoothoot', primaryType: 'Flying', accentHex: '#0284C7', softBgHex: '#F0F9FF', soundHint: 'hoot-hoot', funWord: 'Round clock owl' },
  { letter: 'I', id: 174, slug: 'igglybuff', name: 'Igglybuff', primaryType: 'Fairy', accentHex: '#E11D48', softBgHex: '#FFF1F2', soundHint: 'ig-lee-buff', funWord: 'Bouncy pink puff' },
  { letter: 'J', id: 39, slug: 'jigglypuff', name: 'Jigglypuff', primaryType: 'Fairy', accentHex: '#DB2777', softBgHex: '#FDF2F8', soundHint: 'jig-lee-puff', funWord: 'Sweet lullaby singer' },
  { letter: 'K', id: 775, slug: 'komala', name: 'Komala', primaryType: 'Normal', accentHex: '#475569', softBgHex: '#F1F5F9', soundHint: 'ko-mah-luh', funWord: 'Dreamy log hugger' },
  { letter: 'L', id: 448, slug: 'lucario', name: 'Lucario', primaryType: 'Fighting', accentHex: '#2563EB', softBgHex: '#EFF6FF', soundHint: 'loo-car-ee-oh', funWord: 'Friendly blue hero' },
  { letter: 'M', id: 258, slug: 'mudkip', name: 'Mudkip', primaryType: 'Water', accentHex: '#0284C7', softBgHex: '#F0F9FF', soundHint: 'mud-kip', funWord: 'Splashy fin friend' },
  { letter: 'N', id: 714, slug: 'noibat', name: 'Noibat', primaryType: 'Flying', accentHex: '#7C3AED', softBgHex: '#F5F3FF', soundHint: 'noy-bat', funWord: 'Purple sound bat' },
  { letter: 'O', id: 501, slug: 'oshawott', name: 'Oshawott', primaryType: 'Water', accentHex: '#0284C7', softBgHex: '#F0F9FF', soundHint: 'osh-uh-wot', funWord: 'Shell-holding otter' },
  { letter: 'P', id: 25, slug: 'pikachu', name: 'Pikachu', primaryType: 'Electric', accentHex: '#CA8A04', softBgHex: '#FEFCE8', soundHint: 'pee-kuh-choo', funWord: 'Bright yellow spark' },
  { letter: 'Q', id: 912, slug: 'quaxly', name: 'Quaxly', primaryType: 'Water', accentHex: '#0369A1', softBgHex: '#E0F2FE', soundHint: 'kwak-slee', funWord: 'Tidy little duck' },
  { letter: 'R', id: 722, slug: 'rowlet', name: 'Rowlet', primaryType: 'Grass', accentHex: '#15803D', softBgHex: '#F0FDF4', soundHint: 'row-let', funWord: 'Bow-tie forest owl' },
  { letter: 'S', id: 7, slug: 'squirtle', name: 'Squirtle', primaryType: 'Water', accentHex: '#0284C7', softBgHex: '#F0F9FF', soundHint: 'skwur-tul', funWord: 'Sunny turtle pal' },
  { letter: 'T', id: 175, slug: 'togepi', name: 'Togepi', primaryType: 'Fairy', accentHex: '#E11D48', softBgHex: '#FFF1F2', soundHint: 'toe-guh-pee', funWord: 'Cheerful egg friend' },
  { letter: 'U', id: 197, slug: 'umbreon', name: 'Umbreon', primaryType: 'Dark', accentHex: '#334155', softBgHex: '#F1F5F9', soundHint: 'um-bree-on', funWord: 'Moonlit ring pal' },
  { letter: 'V', id: 37, slug: 'vulpix', name: 'Vulpix', primaryType: 'Fire', accentHex: '#C2410C', softBgHex: '#FFF7ED', soundHint: 'vul-piks', funWord: 'Curly six-tail fox' },
  { letter: 'W', id: 831, slug: 'wooloo', name: 'Wooloo', primaryType: 'Normal', accentHex: '#475569', softBgHex: '#F1F5F9', soundHint: 'woo-loo', funWord: 'Soft rolling sheep' },
  { letter: 'X', id: 716, slug: 'xerneas', name: 'Xerneas', primaryType: 'Fairy', accentHex: '#2563EB', softBgHex: '#EFF6FF', soundHint: 'zur-nee-us', funWord: 'Rainbow forest deer' },
  { letter: 'Y', id: 835, slug: 'yamper', name: 'Yamper', primaryType: 'Electric', accentHex: '#D97706', softBgHex: '#FFFBEB', soundHint: 'yam-per', funWord: 'Speedy spark corgi' },
  { letter: 'Z', id: 570, slug: 'zorua', name: 'Zorua', primaryType: 'Dark', accentHex: '#BE123C', softBgHex: '#FFF1F2', soundHint: 'zor-oo-uh', funWord: 'Playful tricky fox' },
];

export const ALPHABET_BY_LETTER: Record<string, PokemonAlphabetEntry> = Object.fromEntries(
  POKEMON_ALPHABET.map((entry) => [entry.letter, entry])
);

export const ALL_LETTERS = POKEMON_ALPHABET.map((entry) => entry.letter);
