import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { CineIcon } from '@/components/CineIcon';
import type { CineIconName } from '@/components/CineIcon';
import { font, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

const SLOT_W = 120;

/**
 * An empty page (Poster and print, DESIGN.md): one big picture slot, the shape of the poster that will go
 * there, with the tab's own icon in it; then one line of what goes here and, when there's something to do,
 * one gold button for it. `scene` only picks the slot's icon when none is given: the Diary and lists show
 * the diary's, the Watchlist and Recap pass their own.
 */
export function EmptyScene({ theme, scene, icon, title, text, action }: {
  theme: Theme;
  scene: 'ticket' | 'strip';
  /** The slot shows this. */
  icon?: CineIconName;
  title: string;
  text: string;
  action?: { label: string; icon?: CineIconName; onPress: () => void };
}) {
  const ink = theme.dark ? theme.border : theme.textMuted + '73';
  return (
    <View style={styles.wrap}>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.slot, { backgroundColor: theme.card, borderColor: ink }]}
      >
        <CineIcon name={icon ?? (scene === 'ticket' ? 'diary' : 'watchlist')} size={34} color={theme.textMuted} />
      </View>
      <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[styles.text, { color: theme.textMuted }]}>{text}</Text>
      {action && (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 }]}
        >
          {action.icon && <CineIcon name={action.icon} size={20} color={theme.accentText} />}
          <Text style={[styles.buttonText, { color: theme.accentText }]}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10, paddingTop: 48, paddingHorizontal: 28 },
  // Dashes are for empty "add" slots (DESIGN.md), and this is the one place a poster is missing.
  slot: {
    width: SLOT_W,
    height: SLOT_W * 1.5,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { fontFamily: fonts.uiBold, fontSize: font.title2, textAlign: 'center', marginTop: 14 },
  text: { fontFamily: fonts.ui, fontSize: font.body, textAlign: 'center', lineHeight: 21, maxWidth: 340 },
  button: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 22, borderRadius: 24, marginTop: 10 },
  buttonText: { fontFamily: fonts.uiSemibold, fontSize: font.body },
});
