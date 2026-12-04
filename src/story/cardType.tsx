import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import { Text } from '@/components/AppText';
import { fonts } from '@/lib/theme';

import type { Palette } from './palettes';

/**
 * Type for every story card. A card is laid out 360 points wide and fills a phone's screen in Instagram, so a
 * point here is about a point there: the typewriter face (Courier Prime, thin even in bold) needs 11 to read as a
 * label and 13 as a line of text. Nothing on a card goes below LABEL, except inside a ticket row (SMALL).
 */
export const CARD_TYPE = {
  kicker: { fontFamily: fonts.ticketBold, fontSize: 12, letterSpacing: 2.4 },
  label: { fontFamily: fonts.ticketBold, fontSize: 11, letterSpacing: 1.2 },
  small: { fontFamily: fonts.ticketBold, fontSize: 10, letterSpacing: 0.8 },
  body: { fontFamily: fonts.ticket, fontSize: 13, lineHeight: 18 },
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

/** The ticket stub at the foot of a card: who was there (ADMIT ONE) | the day. */
export function CardStub({ p, left, right }: { p: Palette; left: string; right: string }) {
  return (
    <View style={[styles.stub, { borderColor: p.muted + '88' }]}>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.stubText, { color: p.muted }]}>{left}</Text>
      <View style={[styles.stubTear, { borderColor: p.muted + '88' }]} />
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
  stub: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderStyle: 'dashed', borderRadius: 6, paddingLeft: 14 + 1.8, paddingRight: 14, height: 36, gap: 12 },
  stubText: { ...CARD_TYPE.label, letterSpacing: 1.8, lineHeight: 16, includeFontPadding: false, transform: [{ translateY: 1 }] },
  stubTear: { alignSelf: 'stretch', borderLeftWidth: 1, borderStyle: 'dashed', marginLeft: -1.8 },
});
