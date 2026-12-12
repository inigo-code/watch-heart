import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/AppText';
import { HeaderDisc } from '@/components/BackDisc';
import { Stars } from '@/components/Film';
import { Hero, heroHeight } from '@/components/Hero';
import { trackable } from '@/api/episodes';
import { DangerButton } from '@/components/DangerButton';
import { AddToList } from '@/components/lists/AddToList';
import { ConfirmTrash } from '@/components/ConfirmTrash';
import { ReviewText } from '@/components/ReviewText';
import { hasReview } from '@/lib/review';
import { SectionLabel } from '@/components/SectionLabel';
import { TitleExtras } from '@/components/TitleExtras';
import { Synopsis, TitleMore, useAbout } from '@/components/title/AboutTitle';
import { FriendsOnTitle } from '@/components/title/FriendsOnTitle';
import { Conversation, LikedBy, SocialBar } from '@/components/friends/Social';
import { useFriends } from '@/friends/FriendsProvider';
import { useMyId } from '@/friends/useSocial';
import { useSettings } from '@/settings/SettingsProvider';
import { Face, openTitle } from '@/components/title/Rows';
import { useToast } from '@/components/Toast';
import { TopScrim } from '@/components/TopScrim';
import { dayParts, friendlyDate } from '@/lib/dates';
import { easeNextLayout } from '@/lib/motion';
import { viewingLine } from '@/lib/viewing';
import { bigNumber, font, fonts, useTheme } from '@/lib/theme';
import { useLists } from '@/lists/ListsProvider';
import { useDiary } from '@/store/DiaryStore';
import type { Title } from '@/store/types';
import { plainProgress } from '@/lib/tracking';

export default function EntryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, getEntry, viewingsOf, deleteEntry, restoreEntry } = useDiary();
  const entry = getEntry(id);
  const [reveal, setReveal] = useState(false);
  const [scrollY] = useState(() => new Animated.Value(0));
  const { width } = useWindowDimensions();
  const [listing, setListing] = useState(false);
  const [trashing, setTrashing] = useState(false);
  const { listsWith } = useLists();
  const { about } = useAbout(entry?.source === 'tmdb' ? entry.sourceId : null);
  const { available, friends } = useFriends();
  const { settings } = useSettings();
  // Friends can like and comment on what they can see: your diary, while you share it.
  const me = useMyId(available);
  const social = !!me && friends.length > 0 && settings.sharing.diary;
  const [writing, setWriting] = useState(false);

  if (!ready) return <View style={{ flex: 1 }} />;
  if (!entry || entry.deletedAt !== null) {
    return (
      <View style={styles.missing}>
        <Text style={[styles.missingText, { color: theme.textMuted }]}>This entry is gone. It may be in Trash.</Text>
      </View>
    );
  }

  const viewings = viewingsOf(entry.source, entry.sourceId);
  const title: Title = {
    kind: entry.kind,
    source: entry.source,
    sourceId: entry.sourceId,
    title: entry.title,
    year: entry.year,
    posterUrl: entry.posterUrl,
    backdropUrl: entry.backdropUrl,
    genres: entry.genres,
    runtime: entry.runtime,
    credit: entry.credit,
  };
  const onLists = listsWith(entry);
  const { day, weekday, month } = dayParts(entry.watchedOn);
  const hideReview = entry.spoilers && !reveal;

  const remove = () => {
    deleteEntry(entry.id);
    toast(`Moved “${entry.title}” to Trash`, { label: 'Undo', onPress: () => restoreEntry(entry.id) });
    if (router.canGoBack()) router.back();
    else router.replace('/diary');
  };

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderDisc icon="create-outline" label="Edit entry" onPress={() => router.push({ pathname: '/log', params: { id: entry.id } })} />
          ),
        }}
      />
      <Animated.ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        scrollEventThrottle={16}
        // The comment box is a sheet inside this page: without this, a tap on Send only closes the keyboard.
        keyboardShouldPersistTaps="handled"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
      >
        <Hero
          t={entry}
          theme={theme}
          topInset={insets.top}
          scrollY={scrollY}
          onPoster={entry.source === 'tmdb' && entry.sourceId ? () => router.push({ pathname: '/poster/[id]', params: { id: entry.id } }) : undefined}
        />

        <View style={styles.body}>
          {/* The viewing (Poster and print): the day in a big number beside what you noted, on a plain card. */}
          <View style={[styles.ticket, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {/* Undated: "Date ?", as in the diary's row, not the day it was logged. */}
            <View style={[styles.stub, { borderRightColor: theme.border }]}>
              <Text style={[styles.stubSmall, { color: theme.textMuted }]} maxFontSizeMultiplier={1.3}>{entry.undated ? 'Date' : weekday}</Text>
              <Text style={[styles.stubDay, { color: theme.text }]} maxFontSizeMultiplier={1.2}>{entry.undated ? '?' : day}</Text>
              {!entry.undated && <Text style={[styles.stubSmall, { color: theme.textMuted }]} maxFontSizeMultiplier={1.3}>{month}</Text>}
            </View>
            <View style={styles.ticketBody}>
              <Text style={[styles.watched, { color: theme.textMuted }]}>
                {entry.season ? `Season ${entry.season}, ` : ''}
                {/* The day and month are beside it; the line adds the year. */}
                {entry.season ? (entry.rewatch ? 'rewatched' : 'watched') : entry.rewatch ? 'Rewatched' : 'Watched'}
                {entry.undated ? ', date unknown' : ` in ${entry.watchedOn.slice(0, 4)}`}
              </Text>
              <View style={styles.line}>
                {entry.rating ? (
                  <Stars rating={entry.rating} size={22} color={theme.star} />
                ) : (
                  <Text style={[styles.unrated, { color: theme.textMuted }]}>No rating</Text>
                )}
                {entry.liked && <Ionicons name="heart" size={22} color={theme.like} accessibilityLabel="Liked" />}
              </View>
              {!!entry.progress && <Text style={[styles.progress, { color: theme.text }]}>{plainProgress(entry.progress)}</Text>}
              {!!entry.companions?.length && (
                <View style={styles.with}>
                  <Ionicons name="people" size={15} color={theme.textMuted} />
                  <Text style={[styles.withLabel, { color: theme.textMuted }]}>With</Text>
                  {entry.companions.map((n) => (
                    <Pressable
                      key={n}
                      onPress={() => router.navigate({ pathname: '/diary', params: { q: n } })}
                      accessibilityRole="button"
                      accessibilityLabel={`Everything you watched with ${n}`}
                      hitSlop={4}
                      style={({ pressed }) => [styles.withPill, { backgroundColor: theme.chip, borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}
                    >
                      <Text style={[styles.withName, { color: theme.text }]}>{n}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </View>

          {(!!entry.vibes?.length || !!viewingLine(entry) || !!entry.character) && (
            <View style={styles.viewingWrap}>
              {!!entry.vibes?.length && (
                <View style={styles.vibes}>
                  {entry.vibes.map((v) => (
                    <Text key={v} style={[styles.vibe, { color: theme.text, backgroundColor: theme.chip }]}>
                      {v}
                    </Text>
                  ))}
                </View>
              )}
              {!!viewingLine(entry) && <Text style={[styles.viewingLine, { color: theme.textMuted }]}>{viewingLine(entry)}</Text>}
              {entry.character && (
                <View style={[styles.character, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Face uri={entry.character.photo} name={entry.character.name} theme={theme} size={48} round />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.characterLabel, { color: theme.textMuted }]}>Favourite character</Text>
                    <Text style={[styles.characterName, { color: theme.text }]}>{entry.character.name}</Text>
                    {!!entry.character.actor && <Text style={[styles.characterActor, { color: theme.textMuted }]}>{entry.character.actor}</Text>}
                  </View>
                </View>
              )}
            </View>
          )}

          <TitleExtras source={entry.source} sourceId={entry.sourceId} imdbId={entry.imdbId} title={entry.title} year={entry.year} series={entry.kind !== 'movie'} theme={theme} />

          {hasReview(entry) && (
            <View style={styles.reviewWrap}>
              <SectionLabel theme={theme}>Review</SectionLabel>
              {hideReview ? (
                <Pressable
                  onPress={() => {
                    easeNextLayout();
                    setReveal(true);
                  }}
                  style={[styles.spoiler, { backgroundColor: theme.card, borderColor: theme.border }]}
                  accessibilityRole="button"
                >
                  <Ionicons name="eye-off-outline" size={18} color={theme.textMuted} />
                  <Text style={[styles.spoilerText, { color: theme.textMuted }]}>Contains spoilers. Tap to read.</Text>
                </Pressable>
              ) : (
                <ReviewText entry={entry} theme={theme} style={{ ...styles.review, color: theme.text }} />
              )}
            </View>
          )}

          {social && me && (
            <View style={styles.social}>
              <SocialBar ownerId={me} entryId={entry.id} theme={theme} mine onComment={() => setWriting(true)} />
              <LikedBy ownerId={me} entryId={entry.id} theme={theme} />
              <Conversation ownerId={me} entryId={entry.id} theme={theme} mine ownerName="you" writing={writing} onWriting={setWriting} />
            </View>
          )}

          {entry.tags.length > 0 && (
            <View style={styles.tags}>
              {entry.tags.map((t) => (
                <Text key={t} style={[styles.tag, { color: theme.text, borderColor: theme.border }]}>
                  #{t}
                </Text>
              ))}
            </View>
          )}

          <View style={styles.actions}>
            <Action
              theme={theme}
              icon="sparkles-outline"
              label="Story card"
              onPress={() => router.push({ pathname: '/card/[id]', params: { id: entry.id } })}
              primary
            />
            <Action theme={theme} icon="repeat" label="Log again" onPress={() => router.push({ pathname: '/log', params: { again: entry.id } })} />
            <Action theme={theme} icon="albums-outline" label={onLists.length ? `On ${onLists.length} ${onLists.length === 1 ? 'list' : 'lists'}` : 'Add to list'} onPress={() => setListing(true)} />
            {trackable(entry) && (
              <Action
                theme={theme}
                icon="list-outline"
                label="Episodes"
                onPress={() =>
                  router.push({
                    pathname: '/track',
                    params: {
                      title: JSON.stringify({
                        kind: entry.kind,
                        source: entry.source,
                        sourceId: entry.sourceId,
                        title: entry.title,
                        year: entry.year,
                        posterUrl: entry.posterUrl,
                        backdropUrl: entry.backdropUrl,
                        genres: entry.genres,
                        runtime: entry.runtime,
                        credit: entry.credit,
                      }),
                    },
                  })
                }
              />
            )}
          </View>

          {viewings.length > 1 && (
            <View style={styles.viewings}>
              <SectionLabel theme={theme}>Your viewings ({viewings.length})</SectionLabel>
              {viewings.map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() => v.id !== entry.id && router.push({ pathname: '/entry/[id]', params: { id: v.id } })}
                  style={[styles.viewing, { borderBottomColor: theme.border }]}
                >
                  <Text style={[styles.viewingDate, { color: v.id === entry.id ? theme.accent : theme.text }]}>{friendlyDate(v.watchedOn)}</Text>
                  <Stars rating={v.rating} size={13} color={theme.star} />
                  {v.liked && <Ionicons name="heart" size={13} color={theme.like} />}
                </Pressable>
              ))}
            </View>
          )}

          <FriendsOnTitle source={entry.source} sourceId={entry.sourceId} theme={theme} />

          {about && (
            <>
              <Synopsis
                about={about}
                overview=""
                theme={theme}
                label={entry.kind === 'movie' ? 'About the film' : entry.kind === 'tv' ? 'About the series' : 'About the anime'}
                onMore={() => openTitle(title)}
              />
              <TitleMore id={entry.sourceId} t={title} about={about} theme={theme} />
            </>
          )}

          <DangerButton theme={theme} label="Move to trash" onPress={() => setTrashing(true)} />
        </View>
      </Animated.ScrollView>
      <TopScrim scrollY={scrollY} theme={theme} topInset={insets.top} from={heroHeight(width) - 56} />
      <AddToList item={listing ? entry : null} theme={theme} onClose={() => setListing(false)} />
      <ConfirmTrash title={trashing ? entry.title : null} onConfirm={remove} onClose={() => setTrashing(false)} />
    </View>
  );
}

function Action({
  theme,
  icon,
  label,
  onPress,
  primary,
}: {
  theme: ReturnType<typeof useTheme>;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const fg = primary ? theme.accentText : theme.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: primary ? theme.accent : theme.chip },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Ionicons name={icon} size={17} color={fg} />
      <Text style={[styles.actionText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  viewingWrap: { gap: 10 },
  vibes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  vibe: { fontFamily: fonts.uiMedium, fontSize: font.caption, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, overflow: 'hidden' },
  viewingLine: { fontFamily: fonts.ui, fontSize: font.footnote },
  character: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 10 },
  characterLabel: { fontFamily: fonts.uiSemibold, fontSize: 12 },
  characterName: { fontSize: font.body, fontWeight: '700' },
  characterActor: { fontFamily: fonts.ui, fontSize: font.caption },
  with: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 6 },
  withLabel: { fontFamily: fonts.uiSemibold, fontSize: font.caption },
  // Tappable things are pills (Poster and print), never underlined text: each opens the Diary for that person.
  withPill: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 999, borderWidth: 1 },
  withName: { fontFamily: fonts.uiSemibold, fontSize: font.footnote },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  missingText: { fontFamily: fonts.ui, fontSize: font.body, textAlign: 'center' },
  body: { padding: 16, gap: 20 },
  social: { gap: 12 },
  ticket: { flexDirection: 'row', borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  stub: { width: 84, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRightWidth: StyleSheet.hairlineWidth },
  stubSmall: { fontFamily: fonts.uiSemibold, fontSize: 13 },
  stubDay: { ...bigNumber, fontSize: 40, lineHeight: 46 },
  ticketBody: { flex: 1, padding: 14, gap: 8, justifyContent: 'center' },
  watched: { fontFamily: fonts.uiSemibold, fontSize: font.caption },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unrated: { fontFamily: fonts.ui, fontSize: font.body },
  progress: { fontFamily: fonts.uiMedium, fontSize: font.footnote },
  reviewWrap: { gap: 8 },
  review: { fontFamily: fonts.note, fontSize: 21, lineHeight: 28 },
  spoiler: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 10, padding: 16 },
  spoilerText: { fontFamily: fonts.ui, fontSize: font.body },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { fontFamily: fonts.ui, fontSize: font.footnote, borderWidth: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  action: { flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24 },
  actionText: { fontFamily: fonts.uiSemibold, fontSize: font.footnote },
  viewings: { gap: 4 },
  viewing: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  viewingDate: { fontFamily: fonts.ui, fontSize: font.body, flex: 1 },
});
