# Wordtide Challenge • pre-launch build

## Start here

Extract the entire archive. The server and the game run together. Use Node.js 24. From this folder:

    node test.mjs
    node server.mjs

Visit http://127.0.0.1:3000/ on that computer. Tests use temporary memory-only data. The local server writes to wordtide.db. No npm packages are needed. Opening index.html directly gives practice only.

## Host on Railway

1. Put the extracted files at the top level of a private GitHub repository. Keep Dockerfile alongside server.mjs and index.html. Never commit a database or a player code.
2. Create a Railway project from that repository. Run the supplied Dockerfile with one instance and attach a persistent volume at /data before accepting scores.
3. The container binds to 0.0.0.0 and uses PORT (default 3000). Its DB_PATH is /data/wordtide.db. Ensure the volume is writable by the node user. On Railway, if the root-owned volume rejects writes, Railway documents RAILWAY_RUN_UID=0 for this case. Prefer a volume writable by the restricted user where possible.
4. Use an HTTPS domain at the site root. The container sets COOKIE_SECURE=1. Running Docker only on HTTP during development may require COOKIE_SECURE=0 for local testing. Never use that setting on the public site.
5. Configure a trusted reverse proxy to set the client address. Enable TRUST_PROXY=1 only when that proxy supplies the actual client address as the last X-Forwarded-For value and the service cannot be reached directly. Otherwise the server applies shared IP rate limits to the proxy address. Add edge limits before opening registration broadly.
6. Back up /data and verify restoration. The SQLite database and its WAL belong together. For a simple consistent backup stop the service and copy the entire volume. Keep a single writer. This version uses new account and game tables. Previous anonymous scores do not count as verified scores.

## Playing

Select My profile to register with a public username and optional country. Country is self-selected, fixed and visible on the leaderboard when supplied. Save the private code in a password manager. It is displayed only at registration. Use it to sign in elsewhere. There is no email recovery. Sessions expire after 30 days. Signing out ends that device's session.

Opening the online game while signed in awards 1 pearl on the first UTC day, then 2 through 7 per consecutive day, capped at 7 daily. Themes unlock at 1, 6 and 21 lifetime pearls. Select a theme in My profile → Pearl rewards. Ranked results, streaks, badges and pearls belong to the account. Practice times and selected theme stay on the device.

Daily gives everyone the same board until 00:00 UTC. Trace five letters per word. One attempt per account per day, even after signing out. Successful moves save on the server. Time continues during breaks and includes network latency. Each elapsed second rounded up costs 5 points from 10,000, minimum 1. Highest summed score from Monday through Sunday UTC wins the weekly tournament. Ties share rank. World displays the top 50 plus your own position. Select a country to recalculate positions within it. Last week shows final standings.

Share opens the device share sheet or a copyable result. Daily links expire at the UTC reset. Practice links open the same layout. Results contain no sign-in code. The app caches practice files only. Online features need a connection.

## Before inviting the public

- Test on real iPhone Safari and Android Chrome under HTTPS. Install from the browser, reopen in standalone mode, then test practice in airplane mode. On iPhone, save the code before installing in case you need to sign in again.
- Register two different accounts, resume a partially played puzzle on another device, check country filters, test sharing and verify scores survive redeployment.
- Establish a privacy notice, account recovery/deletion support, name moderation and database retention policy for the intended audience. The database includes usernames, regions, hashed credentials, sessions, activity dates, game times and results. In-memory rate limits use network addresses.
- Ranked paths, duplicate moves, timing and points are checked on the server. Controls discourage casual cheating. They cannot prevent all automation, account farming, collusion or inaccurate country choices. This build is intended for casual play without prizes.
