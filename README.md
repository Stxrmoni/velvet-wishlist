# Velvet Wishlist

A private gift-planning app for families, built for the phone first. It replaced the shared Trello board we used to run Christmas and birthdays.

Everyone keeps their own wishlist. Everyone else can quietly claim, split and chat about what to buy, and the app keeps all of that out of sight of the person the gift is for.

<p align="center">
  <img src="docs/demo.gif" width="300" alt="A quick tour: a board, four themes and a secret chat">
</p>

![Four of the themes](docs/themes.png)

<p>
  <img src="docs/feed.png" width="260" alt="A board with split-it and price-drop badges">
  <img src="docs/chat.png" width="260" alt="Secret chat with a gift mention">
</p>

## What it does

- **Boards with invite codes.** One board per family or friend group. Join with a code.
- **Continue as guest.** Just a name and birthday to start; add an email and password later and keep everything.
- **Get back in without email.** Everyone gets a recovery code, and a board manager can make a one-day reset code for someone who's locked out.
- **Move over from Trello.** A manager imports a Trello board's .json export; each list becomes a column that can be moved onto a real person once they join.
- **Wishlists with the surprise protected.** The app hides who claimed your gifts, and the chat about you is blocked by the database for you.
- **Secret chat per person**, with `@` to mention one of their gifts and replies to individual messages.
- **Claim it, split it, or take a share.** Tracks bought, paid and given, including split payments.
- **Kids' lists** run by one or more parents or managers.
- **Secret Santa** draws, done server-side so nobody can peek at the pairs.
- **Price-drop bot** that checks product pages and shows "Save $70 · 28%".
- **Add from any site**: paste a link and the title, price and picture fill in, or use the bookmarklet.
- **Most-wanted stars, Easy View for older relatives, birthday reminders, a shopping list.**
- **39 themes**, including painted and hand-drawn backgrounds and a few "worlds" for kids.
- **Installs to the home screen**, works offline, no push spam: activity shows in the bell only.

## How it's built

| Part | What |
| --- | --- |
| Frontend | React 19, Vite, Tailwind 4 (`src/`) |
| Backend | [PocketBase](https://pocketbase.io) with JS hooks and migrations (`backend/`) |
| Price bot | Python (`bot.py`, `pricing.py`) |
| Backups | `backup.py`, a nightly SQLite-safe snapshot |

The security rules live in the PocketBase migrations (`backend/pb_migrations/`), so the database itself enforces who can see what, not just the UI.

## Design notes

- **Rules in the database, not the UI.** Who can read or write what is enforced by PocketBase collection rules in `backend/pb_migrations/`. For example, the chat about you can't be read by you, and you can't start a chat about yourself, even through the API.
- **Server-side routes for the sensitive bits.** Boards can't be listed by non-members, so joining by invite code goes through a server route (`join_board.pb.js`). The Secret Santa draw (`santa.pb.js`) writes each pair where only the giver can read it, and the response never contains the pairs, so even whoever starts the round can't see them.
- **Parents and managers.** Kids' lists are guarded by a hook (`kids_guard.pb.js`): only board managers or a kid's parents can edit that kid or add, edit and delete their public gifts, though anyone on the board can still claim them.
- **Recovery without an email service.** Recovery and reset codes are stored only as hashes, in hidden fields no client can read or write (`account.pb.js`). Codes are long enough that they can't be guessed, and the recover route is throttled anyway. A guest is a normal account with a random hidden login kept on their device.
- **Phone first.** Designed and tested at 390px: tap targets, bottom sheets, safe areas, installable and usable offline.
- **Known gap.** Hiding who claimed *your own* gifts is done in the app, not by the database, so a technical user calling the API directly could see it. Fine for a family, not for strangers.

## Run it yourself

You need Node 20+ and the PocketBase binary.

```bash
# 1. backend
cd backend
pocketbase serve --http=127.0.0.1:8090 \
  --dir=./pb_data --migrationsDir=./pb_migrations --hooksDir=./pb_hooks

# 2. frontend (in another terminal, from the repo root)
npm install
VITE_PB_URL=http://127.0.0.1:8090 npm run dev
```

For production, run `npm run build` and serve the `dist/` folder from PocketBase's `pb_public/`.

The price bot is optional. It needs a PocketBase superuser, passed as `PB_ADMIN_EMAIL` and `PB_ADMIN_PASSWORD` environment variables.

## Status

A personal project that real families use. It hasn't had a formal security audit, so run your own copy rather than trusting someone else's.

## License

MIT, see [LICENSE](LICENSE).
