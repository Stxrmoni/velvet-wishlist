# Velvet Wishlist

A private gift-planning app for families, built for the phone first. It replaced the shared Trello board we used to run Christmas and birthdays.

Everyone keeps their own wishlist. Everyone else can quietly claim, split and chat about what to buy, and the person the gift is for never sees any of it.

![Four of the themes](docs/themes.png)

## What it does

- **Boards with invite codes.** One board per family or friend group. Join with a code.
- **Wishlists with the surprise protected.** You can't see who claimed your gifts, and the chat about you is hidden from you.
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
