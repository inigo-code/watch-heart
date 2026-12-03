import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { Text } from '@/components/AppText';
import { PREMIUM_FOIL, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

/*
 * Premium's look, ready for when Premium arrives (planned, not shown anywhere yet). It has its own foil gold,
 * apart from the accent, so it reads the same whichever accent someone picks, and it borrows the marquee face:
 * a ticket to the good seats, not a sale sticker.
 */

/** The small foil tag beside a Premium feature's name. */
export function PremiumBadge({ label = 'Premium', style }: { label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={PREMIUM_FOIL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.badge, style]}>
      <Ionicons name="star" size={10} color="#1A1206" />
      <Text style={styles.badgeText}>{label.toUpperCase()}</Text>
    </LinearGradient>
  );
}

/** A card for a Premium feature or offer: the page's card with a thin foil edge and the badge at its head. */
export function PremiumCard({ theme, title, children, style }: { theme: Theme; title: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={PREMIUM_FOIL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.edge, style]}>
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <PremiumBadge />
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.display, fontSize: 14, lineHeight: 16, letterSpacing: 0.6, color: '#1A1206' },
  edge: { borderRadius: 14, padding: 1 },
  card: { borderRadius: 13, padding: 16, gap: 8 },
  title: { fontFamily: fonts.uiSemibold, fontSize: 17 },
});
