import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { Text } from '@/components/AppText';
import { Stars } from '@/components/Film';
import { Tap } from '@/components/Motion';
import { fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

/** The heart on cream paper, in both looks (the Paper look's like pink, which reads on cream). */
const PAPER_LIKE = '#E0314B';

/**
 * The programme note (Poster and print, DESIGN.md): your own words kept like print, in serif on a cream
 * slip with a gold top edge, in both looks. A small label (the day), your stars in deep gold, the words,
 * and an optional foot (the title). With `onPress` the whole note is a button.
 */
export function ProgrammeNote({ theme, label, rating, liked, words, spoilers, foot, lines = 5, onPress, accessibilityLabel, style }: {
  theme: Theme;
  label: string;
  rating: number;
  liked?: boolean;
  /** Your words, already plain text. */
  words: string;
  /** Hide the words behind a line that says so. */
  spoilers?: boolean;
  foot?: ReactNode;
  lines?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const body = (
    <>
      <View style={[styles.edge, { backgroundColor: theme.paperEdge }]} />
      <View style={styles.head}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.label, { color: theme.paperMuted }]} numberOfLines={2}>
          {label}
        </Text>
        <View style={styles.marks}>
          {rating > 0 && <Stars rating={rating} size={15} color={theme.paperStar} />}
          {liked && <Ionicons name="heart" size={15} color={PAPER_LIKE} accessibilityLabel="Loved" />}
        </View>
      </View>
      {spoilers ? (
        <View style={styles.spoilers}>
          <Ionicons name="eye-off-outline" size={16} color={theme.paperMuted} />
          <Text style={[styles.spoilerText, { color: theme.paperMuted }]}>Your review has spoilers. Tap to read it.</Text>
        </View>
      ) : (
        !!words && (
          <Text style={[styles.words, { color: theme.paperInk }]} numberOfLines={lines}>
            {`“${words}”`}
          </Text>
        )
      )}
      {foot ? <View style={styles.foot}>{foot}</View> : null}
    </>
  );
  const frame = [styles.note, { backgroundColor: theme.paper }, !theme.dark && { borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth }, style];
  return onPress ? (
    <Tap onPress={onPress} scale={0.98} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={frame}>
      {body}
    </Tap>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel} style={frame}>
      {body}
    </View>
  );
}

/** A note's foot text, in the note's muted ink. */
export function NoteFoot({ theme, children }: { theme: Theme; children: ReactNode }) {
  return (
    <Text style={[styles.footText, { color: theme.paperMuted }]} numberOfLines={1}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  note: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  edge: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  label: { fontFamily: fonts.uiBold, fontSize: 13, flexShrink: 1 },
  marks: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { fontFamily: fonts.note, fontSize: 21, lineHeight: 27, marginTop: 8 },
  spoilers: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  spoilerText: { fontFamily: fonts.uiMedium, fontSize: 15, flexShrink: 1 },
  foot: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: 'rgba(42,33,24,0.25)' },
  footText: { fontFamily: fonts.uiSemibold, fontSize: 13 },
});
