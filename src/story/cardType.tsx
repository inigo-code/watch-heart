import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import { Text } from '@/components/AppText';
import { fonts } from '@/lib/theme';

import type { Palette } from './palettes';

/**
 * Type for every story card (Poster and print). A card is laid out 360 points wide and fills a phone's screen in
 * Instagram, so a point here is about a point there. Labels are bold sans capitals (a card is a picture, the one
 * place capitals belong); your words are in Instrument Serif, which sits small, so 16 is its line of text and
 * NOTE_ITALIC its quotes. Nothing on a card goes below LABEL, except inside a list row (SMALL).
 */
export const CARD_TYPE = {
  kicker: { fontFamily: fonts.uiBold, fontSize: 12, letterSpacing: 1.6 },
  label: { fontFamily: fonts.uiBold, fontSize: 11, letterSpacing: 0.8 },
  small: { fontFamily: fonts.uiBold, fontSize: 10, letterSpacing: 0.4 },
  body: { fontFamily: fonts.note, fontSize: 16, lineHeight: 21 },
  quote: { fontFamily: fonts.noteItalic, fontSize: 16, lineHeight: 21 },
} satisfies Record<string, TextStyle>;

/** A soft shadow under light text that sits over a photo, so it never melts into a bright part of it. */
export function overPhoto(p: Palette): TextStyle {
  return p.light ? {} : { textShadowColor: 'rgba(0,0,0,0.65)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 };
}

/**
 * The line at the top of a card (JUST WATCHED, FAVOURITE FOUR...), on a plate of the card's own colour with an
 * accent edge, so it reads over a poster's backdrop or a photo as well as over plain ground.
 */
export function CardKicker({ p, children, style }: { p: Palette; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.plate, { backgroundColor: p.bg[0] + 'E6', borderColor: p.accent + '66' }, style]}>
      <Text allowFontScaling={false} numberOfLines={1} style={[CARD_TYPE.kicker, styles.plateText, { color: p.accent }]}>
        {children}
      </Text>
    </View>
  );
}

/** The foot of a card, printed under a hairline: who was there (JUST ME) on the left, the day on the right. */
export function CardStub({ p, left, right }: { p: Palette; left: string; right: string }) {
  return (
    <View style={[styles.stub, { borderColor: p.muted + '88' }]}>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.stubText, { color: p.muted }]}>{left}</Text>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.stubText, { color: p.text }]}>{right}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // 26 high in all (the website's canvas draws the same plate). Letter spacing also goes after the last letter, so
  // the plate is that much wider on the left for the letters to sit in its middle.
  plate: { alignSelf: 'center', borderRadius: 999, borderWidth: 1, paddingLeft: 12 + CARD_TYPE.kicker.letterSpacing, paddingRight: 12, paddingVertical: 4, maxWidth: '100%' },
  // Capitals only, so the room kept under the line for descenders would leave them sitting high: down a point.
  plateText: { lineHeight: 16, includeFontPadding: false, textAlignVertical: 'center', transform: [{ translateY: 1 }] },
  stub: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, height: 36, gap: 12 },
  stubText: { ...CARD_TYPE.label, letterSpacing: 1.2, lineHeight: 16, includeFontPadding: false, transform: [{ translateY: 1 }] },
});
