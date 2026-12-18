# Player Auction

A web app for running live player auctions for sports tournaments. Organizers register tournaments and teams, load players, and run a spin-wheel auction. Captains watch live from their own screens, and anyone with the public link can follow along.

Built with React 18 + Vite, plain CSS, Supabase (sign-in, database with row-level security, realtime, storage) and SheetJS for Excel.

---

## How the whole thing works

1. **The platform owner (Super Admin)** runs the platform. Only `nidhinauction@gmail.com` has this role.
2. **An organizer applies to be an admin.** On **Create account** they choose *Admin (tournament organizer)* and give their phone, organization and sport(s). An ID reference is optional. Their account waits for approval.
3. **The Super Admin reviews the application** on the **Super Admin** page. They can approve it, ask for more information, or decline it with a reason. They can also suspend and reactivate admins and tournaments later.
4. **The approved admin registers a tournament** on **Tournaments**. They enter its name and sport, an optional photo, and at least two teams. Each team needs a name and can have a logo.
5. **The admin loads players** on **Player Prices & Master Data**. A new tournament starts with **no players** and **only its own registered teams**; nothing is copied from other tournaments. The auction's teams follow the teams registered under **Manage tournament** (added, renamed or removed). **Reset Auction** clears every sale but keeps the player list and teams; **Remove All Players** empties the list (only when nothing is sold). They can add them one by one or import an Excel sheet. Each player gets a serial number (**Sl No**), set by hand or with **Randomize Sl Nos**.
6. **Captains and managers join the tournament.** They sign up as *Captain* and pick the tournament and their team, or the admin adds them by email. The tournament's admin approves the request on **Captains & Managers**.
7. **The admin sets the rules** on **Configuration**:
   - each team's purse and squad size;
   - the spin length;
   - how the maximum price per player is worked out;
   - how many recent sales can be reversed.
8. **The live auction** runs on **Live Auction**, or on **Presentation** mode for a projector:
   - The admin spins the wheel. The wheel shows player **numbers**, not names or photos.
   - The wheel stops on a number, and only that number is shown on every screen. The auctioneer can talk about the player before anyone knows who it is.
   - The admin presses **Reveal player**, and the player's profile appears everywhere at the same moment.
   - The admin records the winning team and price. A sale must be between the player's **base price** and that team's **maximum price**. They can also mark the player unsold.
   - Recent sales can be **reversed** if needed, up to the limit set in Configuration. The money goes back to the team and the player returns to the pool.
9. **Everyone follows along.**
   - Captains watch the auction read-only and see their team's remaining purse and squad.
   - With the tournament's **public link** turned on, anyone can watch without signing in.
10. **Deleting a tournament:** under **Tournaments → Manage tournament → Delete tournament**, the admin types the tournament's name to confirm. This permanently removes it with its teams, captains and managers, players, auction, public link and uploaded photos and logos. Only the tournament's own admin can do this (and not while the Super Admin has it suspended). The Super Admin can also delete tournaments at database level.
11. **Results:** **Sold Players**, **Team Purse & Squad**, and the **Workbook** Excel download.

---

## Roles (personas)

| Role | Who | In short |
| --- | --- | --- |
| **Super Admin** | `nidhinauction@gmail.com` only | Approves organizers and oversees every admin, tournament, team, captain and manager. Can suspend or delete admins and suspend tournaments. Never a player, captain or manager in any tournament (the database refuses it), and never listed among users or admins. Watches other admins' auctions **view-only**. |
| **Admin (organizer)** | Someone who applied as an admin and was approved | Runs **only their own** tournaments: teams, players, captains and managers, configuration and the live auction. Can **delete** their own tournaments. |
| **Captain / Manager** | Someone who signed up as a captain and was approved for a tournament, or was added by its admin | **Read-only** view of the tournaments they belong to, with their own team highlighted. |
| **Public viewer** | Anyone with a tournament's public link (`?watch=…`) | Watches that tournament's live board. No sign-in, no controls, no contact details. |

### What each role can open

| Page | Super Admin | Admin | Captain / Manager | Public viewer |
| --- | --- | --- | --- | --- |
| Super Admin console | ✅ | — | — | — |
| Live Auction | ✅ runs their own tournaments; others view-only | ✅ runs it | 👁 read-only | — |
| Presentation (projector) | ✅ (own tournaments) | ✅ | — | — |
| Tournaments (register / manage / delete) | ✅ own only | ✅ own only | — | — |
| Captains & Managers | 👁 (shows the tournament's admin) | ✅ approve, add, remove | 👁 read-only | — |
| Configuration | 👁 for others' tournaments | ✅ | — | — |
| Team Purse & Squad | 👁 | ✅ edit sold players | 👁 own team first | — |
| Player Prices & Master Data | 👁 | ✅ edit, Sl No, import/export, reset | 👁 prices only, **no Sl No** | — |
| Workbook download | ✅ | ✅ | — | — |
| Sold Players | 👁 | 👁 | 👁 | — |
| Public live board (`?watch=…`) | — | turns the link on/off | — | 👁 |

✅ = can change things · 👁 = view only · — = not available. Opening a page you're not allowed to see by typing its address shows Live Auction instead.

Every page has a **Selected tournament** picker in its header. Nothing is shown until a tournament is picked.
- Admins see only their own tournaments.
- Captains see only the tournaments they were approved for.
- The Super Admin sees all tournaments, with other admins' tournaments marked *view only · run by &lt;admin&gt;*.

---

## Approval flows

### 1. Organizer → Super Admin (admin access)

| Status | What the applicant sees | How it gets there |
| --- | --- | --- |
| **Pending** | "Awaiting approval", with their details and a **Check approval status** button. No app pages. | Signs up choosing *Admin*. A notification is queued for the Super Admin. |
| **More information needed** | The Super Admin's question, and a form to update their details and **resubmit** (which sets it back to Pending). | Super Admin clicks **Ask for info** and writes what's needed. |
| **Approved** | The full admin menu. No tournaments until they register one. | Super Admin clicks **Approve**. |
| **Declined** | "Request declined" with the reason. | Super Admin clicks **Decline** and gives a reason (required). |
| **Suspended** | **Can't sign in.** The sign-in form shows "Your admin access is suspended" with the reason, and anyone already signed in is signed out. Their tournaments are paused. | Super Admin clicks **Suspend** on the admin (reason required). **Reactivate** restores access. |
| **Deleted** | The account no longer exists. | Super Admin clicks **Delete** on the admin and types their email to confirm. This permanently deletes the admin **and every tournament they run**, with its teams, captains and managers, players, auction results, public link and uploaded photos and logos. |

The Super Admin works from the **Super Admin** page:
- **Number cards** at the top (Pending admins, Active admins, Tournaments, Running now, Join requests, Users) are clickable. Each one filters the page below to those details; clicking it again clears the filter.
- The admin application queue.
- **Organizers & tournaments:** every admin, grouped with their tournaments, each tournament's teams and each team's captain and manager. Opening an admin also lists everyone in their tournaments: **captains & managers** and **other users** (players and anyone else), with team, tournament and whether they're approved or waiting. Search, filters, and expand/collapse.
- **People:** every user on the platform, including people an admin added by email who haven't signed up yet. It shows each person's account type, when they joined and last signed in, and every tournament they belong to, with the team, role, status and the admin who runs it. Filter by admin, by type (admins, captains & managers, other users, waiting approval, not signed up) or by search.

The **Users** number counts sign-up accounts. Someone an admin approved or added by email appears in People as *Not signed up* until they create an account with that email.

### 2. Captain / Manager → Admin (tournament access)

| Status | What the captain sees | How it gets there |
| --- | --- | --- |
| **Requested (pending)** | "No tournaments yet: ask the tournament's admin to approve your request." | Signs up choosing *Captain* and picks the tournament and team. |
| **Approved** | That tournament in their picker, read-only, with their team first. | The tournament's admin clicks **Approve** on **Captains & Managers**, or adds them by email. |
| **Declined / removed** | The tournament disappears from their picker. | The admin clicks **Decline**, or **Remove** on an approved leader. |

Each team has at most one approved captain and one approved manager. A person can belong to several tournaments, with a different team in each. Admins only see and approve requests for **their own** tournaments.

---

## Live auction features

- **Player numbers (Sl No):**
  - Set per player on Player Prices & Master Data, or use **Randomize Sl Nos** to give everyone a unique random number from 1 to the number of players.
  - Duplicate numbers are refused, and the Excel import/export includes the **Sl No** column.
  - Numbers are shown **only to admins**, and only on the master data page. They never appear in the Live Auction player list.
- **Spin, number, then reveal:**
  - The wheel (Live Auction and Presentation) shows numbers.
  - After a spin, every screen shows only the number until the admin presses **Reveal player**. That includes captains and the public link, and survives a page refresh.
  - Picking a player directly by name shows them straight away.
- **Price limits:** a sale is refused below the player's base price or above the winning team's maximum. The maximum is either a fixed amount per player, or calculated as the purse left minus the base price kept back for each player the team still needs. Editing a sold price later follows the same rule.
- **Reverse sales:** reverse the last 1…N sales, with N set in Configuration (0 turns it off). Teams are refunded and players go back into the pool.
- **Player details:** click a player in the Live Auction list, or a name on Player Prices & Master Data, to open a large profile (photo, role, styles, age, location, prices and status). Admins nominate from that pop-up on Live Auction; the Sl No appears only on the admin master-data page.
- **Unsold players** can be added back one by one or all at once. **Rerun spinner** puts the current player back.
- **Pop-ups and suggestions:**
  - Confirmations and messages use in-app pop-ups.
  - These fields suggest as you type: player names, sports, locations, captain/manager names, and the Super Admin search.

---

## Design system

The whole app uses one dark-glass look, taken from the "lucid" design brief:

- **Backdrop:** the sign-in page uses the drawn arena. Once signed in, every page (Presentation and the public board included) sits on the stadium backdrop: navy sky, floodlights, crowd and ground.
- **Type:** Geist for text and Instrument Serif italic for emphasis. Each page title ends in a serif word ("Live *Auction*", "Team Purse & *Squad*").
- **Colour:** white text, white pill buttons for main actions, frosted glass pills for secondary ones, and blue (`#006FFF` / `#40A3FF`, light tone `#8EC5FF`) for prices, highlights and the spin buttons. Selected tabs are white pills, the same as the nav.
- **Cards:** frosted glass panels with 28px corners. Stat tiles have the cut-corner shape, and the last tile in a row is blue. Pop-ups are solid dark glass.
- **Sign-in page** (`src/LucidLanding.jsx`): a floodlit arena at night (its big screen reads "LOT 07 · ON THE BLOCK") sits behind misted glass. An auctioneer's gavel wipes the mist clear while the counter runs to 100%. Then the gavel strikes, the counter reads SOLD, and the arena turns to day. Scrolling dissolves it into the dark sections below. The arena and gavel are drawn in code in `src/landingArt.js`, so there are no image files to download. Motion uses the Web Animations API with no animation library. Users who ask for reduced motion skip the preloader and see the page at once.
- **Files**, loaded in this order after `src/styles.css`:
  - `src/lucid.css`: tokens (`--l-*`), type, shapes and the sign-in page.
  - `src/lucid-dark.css`: generated. It holds a dark counterpart for every colour rule in `styles.css` and `lucid.css`. If you change colours in those files, run `python scripts/darken.py` from the project folder to regenerate it.
  - `src/lucid-night.css`: the hand-written dark rules (backdrop, nav, pop-ups, fields, selected states).
- **Assets:** no image files; the fonts come from Google Fonts (linked in `index.html`).

## Setting up Supabase

1. Create a Supabase project and turn on **Email** sign-in.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project settings. Restart the dev server after changing it.
3. In the Supabase **SQL Editor**, run these in order:
   1. [`supabase/profiles.sql`](supabase/profiles.sql): accounts and profiles.
   2. [`supabase/tournaments.sql`](supabase/tournaments.sql): tournaments and registrations. Seeds **Winter Cricket Tournament**.
   3. [`supabase/player-photos.sql`](supabase/player-photos.sql): the player photo bucket, if it's missing.
   4. [`supabase/auction-state.sql`](supabase/auction-state.sql): the shared live auction, one per tournament.
   5. [`supabase/admin-requests.sql`](supabase/admin-requests.sql): admin applications.
   6. [`supabase/personas.sql`](supabase/personas.sql): roles, approval flows, Super Admin functions, teams, the public board, and the tournament photo/logo bucket. **Re-run it whenever it changes.** It's safe to run again.
   7. Optional test accounts: create `admin@test.com` yourself in **Authentication**, then run [`supabase/test-accounts.sql`](supabase/test-accounts.sql). It makes `nidhinauction@gmail.com` the Super Admin and `admin@test.com` the approved admin who owns the Winter Cricket tournament. [`supabase/test-captain.sql`](supabase/test-captain.sql) sets up a test captain.
4. **Email notifications** for new requests are queued in `public.admin_request_notifications` and `public.approval_notifications`. To send them as real emails, add a Supabase Database Webhook on `INSERT` that calls an Edge Function or an email service such as Resend, and set `sent_at` on each row once delivered. The browser can't send these emails safely itself.

Nobody can make themselves an admin from the app. Sign-ups always start as *pending*, users can't edit their own role or status, and only the Super Admin's functions change them.

### Where access is enforced

The rules above are enforced by the **database**, through row-level security and checked functions in `supabase/personas.sql`. Hiding things in the app is a second layer, not the protection itself.
- **Admins:** only a tournament's own approved, non-suspended admin (or the Super Admin) can change its teams, members, players, auction or media.
- **Captains:** can read only tournaments where their membership is approved and the tournament isn't suspended.
- **Public link:** goes through a function that returns only that tournament's board. Player emails, phones, the auction history and the reversible-sales list are removed. While a player is hidden, only their number is sent.

Known limits:
- Captains' browsers receive the tournament's auction data, including player numbers, even though the app doesn't display the numbers to them.
- Any signed-in user can list the names of active tournaments; this is needed for the sign-up form.

---

## Running locally

```bash
npm install
npm run dev
```

`npm run build` builds the app for deployment (it does not run tests).

## Excel import

Import and export use SheetJS. Columns:
- Sl No
- Player Name
- Base Price
- Role
- Batting Style
- Bowling Style
- Age
- Location
- Experience
- Image

For **Image**, use a filename from `public/player-images/` or a full image URL. Images embedded inside the Excel file can't be read reliably in the browser. A sample workbook is at `public/dummy-player-list.xlsx`.

## Acceptance tests

The Playwright suite covers sign-in, password reset, admin navigation, presentation mode, player add/edit/remove, Excel download, tournament creation and captain-only navigation.

```bash
npm test                  # build, then run the acceptance suite
npm run test:acceptance   # run the acceptance suite only
```

Playwright's browsers must be installed first (`npx playwright install`). Reports are written to:
- `test-results/acceptance-report.md`
- `test-results/acceptance-report.json`
- `test-results/results.json`
- `acceptance-reports/html/`
