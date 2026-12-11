import { useColorScheme } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import type { AccentKey } from '@/settings/SettingsProvider';

// Poster and print (design/look.md, DESIGN.md): two looks, warm black (the default) and cream paper. The
// pictures lead like posters; what you write is kept like print, on a cream programme note.

const dark = {
  dark: true,
  bg: '#100E0C',
  card: '#1B1815',
  elevated: '#25211D',
  text: '#F4EEE4',
  textMuted: '#A69C90',
  border: '#2E2924',
  accent: '#F5B53D',
  /** The accent on a surface that stays dark in both looks. */
  accentOnDark: '#F5B53D',
  accentText: '#1A1206',
  accentSoft: '#3A2C10',
  chip: '#1B1815',
  chipActive: '#F4EEE4',
  chipActiveText: '#100E0C',
  star: '#F5B53D',
  like: '#FF4D6D',
  danger: '#FF6464',
  toast: '#F4EEE4',
  toastText: '#100E0C',
  overlay: 'rgba(0,0,0,0.65)',
  /** Perforations and sprocket holes: cut out of the card, so they show the screen behind. */
  hole: '#100E0C',
  /** The big chart numbers behind ranked posters: there, but quieter than any text. */
  numeral: '#CDB78E',
  numeralFill: '#1B1815',
  /** Premium (planned, not shown yet): foil gold, the ink on it, and a soft ground. Its own colour, so it reads beside any accent. */
  premium: '#E9C97C',
  premiumInk: '#1A1206',
  premiumSoft: '#2A2213',
  /** The programme note: your own words on cream paper, in both looks. */
  paper: '#F3EDE2',
  paperInk: '#2A2118',
  paperMuted: '#6B5D4D',
  /** Stars and marks printed on the note: a deep gold that reads on cream. */
  paperStar: '#8A5C00',
  paperEdge: '#F5B53D',
};

const light: typeof dark = {
  dark: false,
  bg: '#F3EDE2',
  card: '#FBF7F0',
  elevated: '#FFFFFF',
  text: '#16120E',
  textMuted: '#6B6156',
  border: '#DDD3C3',
  accent: '#8A5C00',
  accentOnDark: '#F5B53D',
  accentText: '#FFFFFF',
  accentSoft: '#F0E2C2',
  chip: '#E9E1D3',
  chipActive: '#16120E',
  chipActiveText: '#F3EDE2',
  star: '#A06E00',
  like: '#E0314B',
  danger: '#B42F2F',
  toast: '#16120E',
  toastText: '#F3EDE2',
  overlay: 'rgba(20,16,12,0.45)',
  hole: '#F3EDE2',
  numeral: '#95712F',
  numeralFill: '#EAE2D2',
  premium: '#8F6A12',
  premiumInk: '#FFFFFF',
  premiumSoft: '#F2E6C6',
  paper: '#FFFDF8',
  paperInk: '#2A2118',
  paperMuted: '#6B5D4D',
  paperStar: '#8A5C00',
  paperEdge: '#F5B53D',
};

export type Theme = typeof dark;

/**
 * Three faces, each with one job (Poster and print):
 * - Bebas Neue, the poster's printed capitals: titles printed on a picture, the wordmark and story cards only.
 *   Page titles and big numbers are Instrument Sans Bold (`heading`, `number`).
 * - Instrument Sans for everything you read and tap. Text picks its weight from `fontWeight` (AppText maps
 *   400/500/600/700 to these files, since Android can't make a custom face bolder on its own).
 * - Instrument Serif for your own words: reviews, notes and quotes (`note`, `noteItalic`).
 * - Courier Prime (`ticket`, `ticketBold`) stays on the printed parts that haven't been redrawn yet (tickets,
 *   story cards); each goes to Instrument Sans or Serif as its screen is redrawn, never as a blanket swap.
 */
export const fonts = {
  display: 'BebasNeue_400Regular',
  poster: 'BebasNeue_400Regular',
  ui: 'InstrumentSans_400Regular',
  uiMedium: 'InstrumentSans_500Medium',
  uiSemibold: 'InstrumentSans_600SemiBold',
  uiBold: 'InstrumentSans_700Bold',
  heading: 'InstrumentSans_700Bold',
  number: 'InstrumentSans_700Bold',
  note: 'InstrumentSerif_400Regular',
  noteItalic: 'InstrumentSerif_400Regular_Italic',
  ticket: 'CourierPrime_400Regular',
  ticketBold: 'CourierPrime_700Bold',
} as const;

/** A page's own title ("Your diary", "Watchlist"): bold sans, sentence case, tight. */
export const pageTitle = { fontFamily: 'InstrumentSans_700Bold', fontSize: 30, lineHeight: 36, letterSpacing: -0.6 } as const;
/** A big number (stats, scores): bold sans, tabular. */
export const bigNumber = { fontFamily: 'InstrumentSans_700Bold', fontVariant: ['tabular-nums'] as const, letterSpacing: -0.5 } as const;

/** The type scale. Pick the nearest step rather than a new number. */
export const font = {
  caption: 13,
  footnote: 14,
  body: 16,
  headline: 17,
  title: 20,
  title2: 24,
  largeTitle: 30,
  marquee: 44,
} as const;

/** Premium's foil, top to bottom, for its badge and card edges (planned, not shown yet). */
export const PREMIUM_FOIL = ['#F7E6B0', '#D7A84A', '#A8781E'] as const;

export const shadow = {
  subtle: '0 1px 3px rgba(0, 0, 0, 0.18)',
  raised: '0 6px 16px rgba(0, 0, 0, 0.32)',
  glow: (color: string) => `0 6px 22px ${color}66`,
} as const;

type AccentSpec = { label: string; note: string; light: [string, string, string]; dark: [string, string, string] };

// [accent, text on accent, soft tint] for each look. Every accent reads at 4.5:1 or better on its look's
// page and cards (the light look's gold, neon and sakura are deeper inks than the dark look's for that).
export const ACCENTS: Record<AccentKey, AccentSpec> = {
  marquee: { label: 'Marquee', note: 'Gold bulbs over the box office', light: ['#8A5C00', '#FFFFFF', '#F0E2C2'], dark: ['#F5B53D', '#1A1206', '#3A2C10'] },
  velvet: { label: 'Velvet', note: 'Red seats, red curtain', light: ['#C0243F', '#FFFFFF', '#F3D3D8'], dark: ['#FF4D6D', '#1A0509', '#3A1119'] },
  neon: { label: 'Neon', note: 'Night city, cyberpunk', light: ['#0B7480', '#FFFFFF', '#CDEDF0'], dark: ['#3DE0F0', '#03191C', '#0F2E33'] },
  sakura: { label: 'Sakura', note: 'For the otaku', light: ['#B0386F', '#FFFFFF', '#F6D7E6'], dark: ['#FF8FC7', '#22091A', '#3B1530'] },
  noir: { label: 'Noir', note: 'Black and white classics', light: ['#2A2622', '#FFFFFF', '#E1DBD0'], dark: ['#E8E4DC', '#0B0A0D', '#2A2830'] },
  // Perks, earned with achievement points.
  emerald: { label: 'Emerald', note: 'A perk: the jade of an old cinema’s seats', light: ['#0A7A4C', '#FFFFFF', '#D2EDDF'], dark: ['#3DDC97', '#04140D', '#0F2E22'] },
  platinum: { label: 'Platinum', note: 'A perk: for the true cinephile', light: ['#4D5966', '#FFFFFF', '#DCE2E8'], dark: ['#CFD8E3', '#0B0A0D', '#25292F'] },
};

export function buildTheme(isDark: boolean, accent: AccentKey): Theme {
  const base = isDark ? dark : light;
  const [a, aText, aSoft] = ACCENTS[accent][isDark ? 'dark' : 'light'];
  // Surfaces that stay dark in both looks (the Diary's film strip, the About card) take the bright accent.
  // The accent is for the main action on a page (and stars, and the tab you're on). A selected chip or
  // segment is the page's ink instead, so a page with filters doesn't turn into a wall of yellow.
  return { ...base, accent: a, accentText: aText, accentSoft: aSoft, accentOnDark: ACCENTS[accent].dark[0] };
}

export function useTheme(): Theme {
  const system = useColorScheme();
  const { settings } = useSettings();
  const isDark = settings.themeMode === 'system' ? system !== 'light' : settings.themeMode === 'dark';
  return buildTheme(isDark, settings.accent);
}

/** Colours for each kind of title, used on badges and stats. */
export const KIND_COLORS = {
  movie: '#F2B84B',
  tv: '#3DE0F0',
  anime: '#FF8FC7',
} as const;

/** Darker inks for the same kinds, readable on screenplay paper. */
const KIND_INK = { movie: '#87600F', tv: '#086C76', anime: '#B8306F' } as const;

export const kindColor = (kind: keyof typeof KIND_COLORS, theme: Theme) => (theme.dark ? KIND_COLORS : KIND_INK)[kind];
