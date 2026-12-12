import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { storage } from '@/lib/storage';
import { supabase } from '@/sync/supabase';

// Likes and comments the moment they happen: this phone gives the server its push address (an Expo push token,
// carried by Google's Firebase Cloud Messaging), and the server's supabase/social-push.sql sends a notification
// when someone likes or comments. Taps open the entry, like every other notification (useMovieNightTaps).
//
// Phones that can't get an address (no Google services, or the server without social-push.sql) keep the
// background check, which looks every 12 hours or so and whenever the app opens.

const KEY = 'watchheart/push-token';
/** The channel the server names in each push. Android shows its name in the app's notification settings. */
export const FRIENDS_CHANNEL = 'friends';

const projectId = (): string | undefined =>
  (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;

/** The address this phone gave the server, if it did. While there is one, the server sends likes and comments. */
export async function pushToken(): Promise<string | null> {
  return storage.getItem(KEY).catch(() => null);
}

/**
 * Gives the server this phone's address while you're signed in and want friend notifications, and takes it back
 * when you don't. Run on every start (the server skips addresses not refreshed in 60 days). Never asks for
 * permission by itself, and never throws.
 */
export async function syncPush(wanted: boolean): Promise<void> {
  try {
    if (!supabase) return;
    const had = await pushToken();
    const { data } = await supabase.auth.getSession();
    const allowed = (await Notifications.getPermissionsAsync()).status === 'granted';
    if (!wanted || !data.session || !allowed) {
      if (had) await dropPush();
      return;
    }
    await Notifications.setNotificationChannelAsync(FRIENDS_CHANNEL, { name: 'Friends: likes and comments', importance: AndroidImportance.HIGH });
    const id = projectId();
    if (!id) return;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    const { error } = await supabase.rpc('save_push_token', { token });
    if (error) {
      // The server can't take it (social-push.sql not run yet): the background check stays in charge.
      await storage.removeItem(KEY).catch(() => {});
      return;
    }
    await storage.setItem(KEY, token);
  } catch {
    // No Google services, no network: the background check stays in charge.
  }
}

/** Takes the address back: before signing out, or when friend notifications are turned off. */
export async function dropPush(): Promise<void> {
  const token = await pushToken();
  await storage.removeItem(KEY).catch(() => {});
  if (token && supabase) await supabase.rpc('drop_push_token', { token }).then(
    () => {},
    () => {},
  );
}

/** Forgets the address on this phone only (the account is gone, and its addresses with it). */
export async function forgetPush(): Promise<void> {
  await storage.removeItem(KEY).catch(() => {});
}
