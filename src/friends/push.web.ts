// The web design preview has no push: the website (Watch Heart Web) has its own live bell instead.
export const FRIENDS_CHANNEL = 'friends';
export async function pushToken(): Promise<string | null> {
  return null;
}
export async function syncPush(_wanted: boolean): Promise<void> {}
export async function dropPush(): Promise<void> {}
export async function forgetPush(): Promise<void> {}
