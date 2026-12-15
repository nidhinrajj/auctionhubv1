# Spin Wheel Player Auction v9

## New in v8
- Presentation/projector mode with a large auction wheel and player profile.
- Player profile displayed whenever a player is nominated by the wheel or picked directly.
- Player master data now supports: Player Name, Base Price, Role, Batting Style, Bowling Style, Age, Location, Experience and Image.
- Dummy player master workbook included at `public/dummy-player-list.xlsx`.
- Dummy player images included at `public/player-images/`.
- Player Prices page imports and exports all player characteristics and image references.
- Live Auction left-side player list supports direct nomination; unsold players can be added back.
- Presentation mode can be opened from Admin via `🖥 Presentation` or `🖥 PRESENTATION MODE`.
- Captains remain read-only.

## Excel image note
The browser uses SheetJS for Excel import. The reliable image field is the `Image` column. It can contain a filename from `public/player-images/` (for example `player-01.svg`) or a full web image URL. The UI also displays the image in the dummy workbook workflow. Embedded Excel drawing images are not reliably exposed by the browser-side SheetJS reader, so the filename/URL column is recommended for production imports.

## Demo accounts
- Authentication uses Supabase email/password accounts. The old demo credentials are no longer enabled.

## Supabase authentication
1. Create a Supabase project and enable Email authentication.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the Supabase project settings.
3. Run [`supabase/profiles.sql`](supabase/profiles.sql), then run [`supabase/tournaments.sql`](supabase/tournaments.sql) in the Supabase SQL Editor. The second script creates tournament registration tables and seeds **Winter Cricket Tournament**. If the photo bucket is missing, run [`supabase/player-photos.sql`](supabase/player-photos.sql) separately. Then run [`supabase/auction-state.sql`](supabase/auction-state.sql) so captains can watch the live auction: the admin’s auction is shared per tournament, captains get read-only live updates, and only approved admins can change it. To try the captain view, create a test user and run [`supabase/test-captain.sql`](supabase/test-captain.sql). Run [`supabase/admin-requests.sql`](supabase/admin-requests.sql) so admin sign-ups wait for approval: only nidhinauction@gmail.com can approve them, from **Admin Requests** in the app.
4. Create users in Supabase Authentication. Add these user metadata fields when creating or editing each user:
	- Admin: `{ "name": "Nidhin", "role": "admin" }` with email `nidhinauction@gmail.com`
	- Captain: `{ "name": "Bulls Captain", "role": "captain", "team": "Watford Bulls" }`
5. Signed-in users can open **Register** and join a tournament as a player, captain, or manager. Player registration stores full name, email, uploaded photo, category, and base price 1000. The photo must be JPG, PNG, or WebP and no larger than 5 MB.
6. Captain and manager registrations are stored only in `tournament_members`; they never enter the player auction pool. Admins approve them and assign or confirm their team. All pending registrations are queued in `approval_notifications` for delivery to `nidhinauction@gmail.com`.
7. The **Captains & Managers** page groups approved tournament leadership by team. Admins can open **Tournaments** and create additional tournaments.
8. Restart the Vite server after changing `.env.local`.

Admin accounts should be created or promoted from Supabase Authentication by an administrator. Public registration never directly creates an admin account. Approval email notifications require a Supabase Edge Function or other trusted backend with an email provider; the browser cannot safely send those notifications.

To send the queued notifications as real emails, create a Supabase Database Webhook on `public.approval_notifications` for `INSERT`, pointing to an Edge Function or email service such as Resend. Mark each delivered row by setting `sent_at`; the queue prevents approval requests from being lost.

## Run
```bash
npm install
npm run dev
```

## Acceptance tests

The acceptance suite covers authentication, password reset, admin navigation, presentation mode, player add/edit/remove, Excel download, tournament creation, and captain-only navigation.

Run everything with:

```bash
npm run build
```

This builds the application and then executes the Playwright acceptance suite. Reports are generated in:

- `test-results/acceptance-report.md` — concise pass/fail summary
- `test-results/acceptance-report.json` — machine-readable test counts
- `test-results/results.json` — Playwright raw results
- `acceptance-reports/html/` — interactive HTML report

To run only the browser acceptance suite:

```bash
npm run test:acceptance
```
