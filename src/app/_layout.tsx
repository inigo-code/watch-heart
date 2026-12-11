import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { CourierPrime_400Regular } from '@expo-google-fonts/courier-prime/400Regular';
import { CourierPrime_700Bold } from '@expo-google-fonts/courier-prime/700Bold';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif/400Regular_Italic';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useFonts } from 'expo-font';
import { Stack, router, usePathname } from 'expo-router';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';

import { TextSizeProvider } from '@/components/AppText';
import { ConfirmProvider } from '@/components/Confirm';
import { ToastProvider } from '@/components/Toast';
import { BackDisc } from '@/components/BackDisc';
import { DiaryLoadFailed } from '@/components/DiaryLoadFailed';
import { SplashOverlay, letSplashGo } from '@/components/SplashOverlay';
import { UpdatePrompt } from '@/components/UpdatePrompt';
import { tmdbKey } from '@/api';
import { omdbKey as omdbKeyFor, watchRegion } from '@/api/omdb';
import { setScoreDefaults } from '@/lib/titleScores';
import { fonts, useTheme } from '@/lib/theme';
import { useMovieNightTaps } from '@/lib/movieNight';
import { startProblemLog } from '@/lib/problemReport';
import { useTmdbFreshness } from '@/lib/tmdbFreshness';
import { AppLockProvider } from '@/lock/AppLockProvider';
import { FriendsProvider } from '@/friends/FriendsProvider';
import { ListsProvider } from '@/lists/ListsProvider';
import { SettingsProvider, useSettings } from '@/settings/SettingsProvider';
import { DiaryStoreProvider, useDiary } from '@/store/DiaryStore';
import { SyncProvider } from '@/sync/SyncProvider';
import { WidgetSync } from '@/widget/WidgetSync';

// Notes errors and crashes for "Report a problem" (About), from the first moment.
startProblemLog();

// Keep the splash up until the fonts, settings and diary are in, so the first thing on screen is the diary
// itself: no titles in the fallback font, no empty Diary that fills a moment later.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Receiving shares needs the native module, which web and Expo Go don't have.
const shareDisabled = Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BebasNeue_400Regular,
    CourierPrime_400Regular,
    CourierPrime_700Bold,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
  });

  // Draw nothing (the splash stays up) until the fonts are in. Android measures text once, so text
  // laid out in the fallback font keeps the wrong width: a gap in the title, cut-off tab labels.
  if (!fontsLoaded && !fontError) return null;

  return (
    <ShareIntentProvider options={{ disabled: shareDisabled, resetOnBackground: true }}>
    <SettingsProvider>
      <DiaryStoreProvider>
        <ListsProvider>
        <SyncProvider>
        <FriendsProvider>
          <ToastProvider>
            <AppLockProvider>
              <SizedText>
                <ConfirmProvider>
                  <Navigator />
                </ConfirmProvider>
              </SizedText>
              <WidgetSync />
            </AppLockProvider>
          </ToastProvider>
        </FriendsProvider>
        </SyncProvider>
        </ListsProvider>
      </DiaryStoreProvider>
    </SettingsProvider>
    </ShareIntentProvider>
  );
}

// Pages above the tabs wear the same header as the ones in them.
const PAGE_HEADER = { headerTransparent: true, headerStyle: { backgroundColor: 'transparent' }, headerBackVisible: false, headerLeft: () => <BackDisc plain /> };

function Navigator() {
  const theme = useTheme();
  const pathname = usePathname();
  const { hasShareIntent } = useShareIntentContext();
  const { ready, loadFailed, entries, watchlist } = useDiary();
  const { ready: settingsReady, loadFailed: settingsFailed, settings, update } = useSettings();
  // Scores warmed from a poster touch use your keys and country from the start.
  useEffect(() => setScoreDefaults(tmdbKey(settings.tmdbKey), omdbKeyFor(settings.omdbKey), watchRegion(settings.watchRegion)), [settings.tmdbKey, settings.omdbKey, settings.watchRegion]);
  useTmdbFreshness();
  useMovieNightTaps();

  // The first run: a fresh install meets the welcome. Anyone who already has a diary, or a name, never does.
  // (Settings that couldn't be read leave `settingsReady` false, so their default "not onboarded" never counts.)
  useEffect(() => {
    if (!ready || !settingsReady || settings.onboarded) return;
    if (entries.length || watchlist.length || settings.name) update({ onboarded: true });
    else if (pathname === '/') router.replace('/welcome');
  }, [ready, settingsReady, settings.onboarded, settings.name, entries.length, watchlist.length, pathname, update]);

  // The native splash hands over to SplashOverlay, which lifts once the diary and settings are in. This
  // is only a safety net, should the overlay never draw.
  useEffect(() => {
    const timer = setTimeout(letSplashGo, 4000);
    return () => clearTimeout(timer);
  }, []);

  // On Android, a shared link arrives through the native module rather than a deep link,
  // so open the Share screen whenever something has been shared and not yet handled.
  useEffect(() => {
    if (hasShareIntent && pathname !== '/share') router.push('/share');
  }, [hasShareIntent, pathname]);

  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <UpdatePrompt />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.bg },
          headerTintColor: theme.text,
          headerTitleStyle: { fontFamily: fonts.uiSemibold, fontSize: 18 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.bg },
          // One way of moving everywhere: pages come in from the right with the page behind easing back a
          // little (smoother than a plain slide); the log form rises from below.
          animation: 'ios_from_right',
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Above the tabs: the pop-ups. Every other page lives in the tabs' own stacks ((tabs)/(home,diary,…)),
            so the tab bar stays on them. */}
        <Stack.Screen name="log" options={{ title: '', presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="poster/[id]" options={{ title: 'Choose a poster', ...PAGE_HEADER }} />
        <Stack.Screen name="share" options={{ title: '', ...PAGE_HEADER }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
      </Stack>
      <DiaryLoadFailed />
      <SplashOverlay ready={(ready || loadFailed) && (settingsReady || settingsFailed)} hold={!settingsReady && !settingsFailed} />
    </>
  );
}

/** Settings → Look → Text size, for every screen. */
function SizedText({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  return <TextSizeProvider size={settings.textSize ?? 1}>{children}</TextSizeProvider>;
}
