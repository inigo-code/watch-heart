# Cloud sync setup (Supabase, free plan)

Watch Heart works without this; the diary then stays on the phone. These steps turn on accounts and
sync. They take about 10 minutes, once.

## 1. Create the project

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Name `watch-heart`, a strong database password (save it in your password manager; the app never
   needs it), and the same region as Prompt Heart's project. Plan: **Free**.

## 2. Create the tables

**SQL Editor → New query**, paste all of [schema.sql](schema.sql), **Run**. It's safe to run again.

A project set up before lists or friends existed only needs the new parts: run [lists.sql](lists.sql) and
[friends.sql](friends.sql) the same way (each is safe to run again). Then
[people.sql](people.sql) for finding people by name, and
[friends-safety.sql](friends-safety.sql) for blocking and profile previews, then
[suggestions.sql](suggestions.sql) for people you might know, then [entry-social.sql](entry-social.sql) for likes
and comments on diary entries, then [comment-reactions.sql](comment-reactions.sql) for emoji reactions on comments,
then [entry-reactions.sql](entry-reactions.sql) for emoji reactions on entries (run it again whenever entry-social.sql
is run again), then [review-heading.sql](review-heading.sql) so a review's heading stays hidden with the review, then
[social-push.sql](social-push.sql) so likes and comments arrive at once (section 6), in that order.

## 3. Email codes (sign-up and forgot password)

Reuse Prompt Heart's Resend setup; the domain is already verified, so there's nothing new to set up there.

1. **Authentication → Emails → SMTP Settings** → **Enable custom SMTP**:

   | Field | Value |
   |---|---|
   | Sender email | `no-reply@mail.tosstheworld.org` |
   | Sender name | `Watch Heart` |
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | a Resend API key (the same one as Prompt Heart's, or a new one at resend.com → API Keys) |

2. **Authentication → Emails → Templates**: for **Confirm signup** and **Reset password**, paste the
   matching file from [email-templates/](email-templates/) into **Message body** and set the subject
   (it's in the comment at the top of each file). Or apply both at once with
   [apply-email-templates.mjs](apply-email-templates.mjs).
3. **Authentication → Providers → Email** (or **Sign In / Providers**): **Confirm email** on, and
   **Email OTP Length** 6.

## 4. Connect the app

**Project Settings → API**: copy the **Project URL** and the **publishable** key (`sb_publishable_…`).
Both are public by design; they ship inside the app, and Row Level Security keeps each person's data
private. Never use the `service_role` / secret key in the app.

For builds and updates (EAS), from the project folder:

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL --value https://YOUR-REF.supabase.co --environment preview --environment production --visibility plaintext --non-interactive
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value sb_publishable_YOUR_KEY --environment preview --environment production --visibility plaintext --non-interactive
```

For `npx expo start` on your PC, put the same two lines in `.env.local` (it's gitignored):

```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Then publish an update (`eas update --channel preview --environment preview`) and the installed app
gets **Settings → Account & sync**.

## 5. Keep the free project awake

Free projects pause after a week without activity. The private repo inigo-code/prompt-heart-backups
reads this database once a day (`.github/workflows/keepalive.yml` there, which also covers Prompt Heart).
It runs there because GitHub switches off scheduled workflows in a public repo after 60 days without a
push. If the project moves, change its URL and publishable key in that file.

## 6. Likes and comments at once (push)

[social-push.sql](social-push.sql) does the server's part: when someone likes or comments, it tells each person it's
news for on their own private Realtime channel (the website's bell listens there) and sends their phones a
notification through Expo's push service, using `pg_net` (it turns that extension on). Its check is
`checks/social-push.check.mjs`. The phone's part needs Firebase Cloud Messaging, once:

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project** (`watch-heart`, Analytics off).
2. **Add app → Android**, package `com.inigocode.watchheart`. Download `google-services.json` into the Watch Heart
   folder. Skip the console's "Add Firebase SDK" step: expo-notifications brings what push needs at build time, and
   `app.config.js` adds the file to the build when it's there. It's kept out of git (`.gitignore`): Firebase says it's
   safe inside an app, but it holds a Google API key and this repo is public. A build made without it works, without push.
   EAS's build servers only get what git tracks, so give them the file as a secret variable, once (Inigo runs it, in the Watch Heart folder):
   `npx eas-cli@latest env:set --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment preview --environment production`.
   `app.config.js` uses that variable on EAS and the local file everywhere else.
3. **Project settings → Service accounts → Generate new private key**. That file *is* secret: don't commit it.
   Run `npx eas-cli@latest credentials`, Android, production, **Google Service Account → Manage your Google
   Service Account Key for Push Notifications (FCM V1)**, upload it, then delete the file.
4. A new build (the native side changed). Phones on older builds keep the background check.

Until all of this is done, nothing breaks: phones can't get a push address, so they keep asking the server
each time the app opens and about twice a day.

## How sync works

- Each diary entry and watchlist item is one JSON row (`data`), private to its owner.
- Changes sync about a second after you make them (at most once a minute), when the app opens or goes
  to the background, and live when another device changes something.
- Conflicts: the most recent edit wins. Deleting for good leaves a tiny tombstone so other devices
  delete it too.
- Signing out keeps the diary on the phone, or removes it if you choose; the account keeps everything.
- **Delete account** in the app deletes the account and all its rows (`delete_my_account()`).
