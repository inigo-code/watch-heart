import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { Poster } from '@/components/Film';
import { Tap } from '@/components/Motion';
import { rail } from '@/components/title/Rows';
import { dayParts } from '@/lib/dates';
import { busiestDay, oneEach } from '@/lib/stats';
import { fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { Entry } from '@/store/types';

const FRAME = 76;
const GAP = 8;

/**
 * The month (or year) in order (Poster and print): each title once, in the order you watched it, its poster with
 * the day under it. The busiest day's posters are ringed in gold, their days are gold, and the caption's gold "Busiest
 * day" names it, so the frame explains itself. A poster opens its entry.
 */
export function RecapReel({ entries, theme }: { entries: Entry[]; theme: Theme }) {
  const frames = useMemo(
    () => [...oneEach(entries)].sort((a, b) => a.watchedOn.localeCompare(b.watchedOn) || a.createdAt - b.createdAt),
    [entries],
  );
  const busiest = useMemo(() => busiestDay(entries), [entries]);
  const busiestWords = busiest ? (({ weekday, day, month }) => `${weekday} ${day} ${month}`)(dayParts(busiest.day)) : '';

  return (
    <View style={styles.wrap}>
      <FlatList
        horizontal
        data={frames}
        keyExtractor={(e) => e.id}
        showsHorizontalScrollIndicator={false}
        style={rail.edge}
        contentContainerStyle={styles.row}
        initialNumToRender={8}
        windowSize={5}
        getItemLayout={(_, i) => ({ length: FRAME + GAP, offset: 16 + (FRAME + GAP) * i, index: i })}
        renderItem={({ item: e }) => {
          const { weekday, day, month } = dayParts(e.watchedOn);
          const lit = busiest?.day === e.watchedOn;
          return (
            <View style={styles.cell}>
              <Tap
                onPress={() => router.push({ pathname: '/entry/[id]', params: { id: e.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${e.title}, ${weekday} ${day} ${month}${lit ? ', your busiest day' : ''}`}
                style={[styles.frame, { borderColor: lit ? theme.accent : 'transparent' }]}
              >
                <Poster uri={e.posterUrl} title={e.title} width={FRAME - 4} theme={theme} radius={5} />
              </Tap>
              <Text style={[styles.code, { color: lit ? theme.accent : theme.textMuted }]} maxFontSizeMultiplier={1.2} numberOfLines={1}>
                {`${day} ${month}`}
              </Text>
            </View>
          );
        }}
      />
      <Text style={[styles.caption, { color: theme.textMuted }]}>
        {busiest && <Text style={[styles.lit, { color: theme.accent }]}>Busiest day</Text>}
        {busiest ? ` ${busiestWords}, with ${busiest.count} viewings. ` : ''}
        {frames.length === 1 ? 'One title' : `${frames.length} titles`}, in the order you watched them.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { paddingHorizontal: 16, paddingVertical: 2, gap: GAP },
  cell: { width: FRAME, gap: 6, alignItems: 'center' },
  frame: { borderWidth: 2, borderRadius: 7, overflow: 'hidden' },
  code: { fontFamily: fonts.uiSemibold, fontSize: 12 },
  caption: { fontFamily: fonts.ui, fontSize: 13, lineHeight: 18 },
  lit: { fontFamily: fonts.uiSemibold },
});
