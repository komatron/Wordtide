# Wordtide • Railway beta server

## Deployment
Extract this archive and put its contents at the root of the Railway-linked repository. Keep the existing server backed up. Run the checks with Node.js 24 first. No npm installation is needed.

    node test.mjs
    node migration-test.mjs
    node server.mjs

The first two commands use isolated test data. The last serves the game at http://127.0.0.1:3000 using a local wordtide.db unless DB_PATH is set.

For a separate beta, set up a fresh Railway service and dedicated volume. For an upgrade retain the existing single replica, /data volume, DB_PATH=/data/wordtide.db and public HTTPS URL. Stop writes and verify a recoverable backup before touching player data. Tables for recovery, hidden users, reports and suspensions are added on startup. Old usernames, credentials and rankings remain in place. Earlier users can issue a recovery key under Manage account. A rollback to older server code will not enforce new moderation rules. Keep a matching copy of the previous code and database.

Keep the Dockerfile at the repository root. The image listens on 0.0.0.0 with PORT defaulting to 3000. The container user must be able to write the mounted volume. The image sets COOKIE_SECURE=1 for HTTPS. Provision an appropriate writable volume. Set TRUST_PROXY=1 only if your trusted proxy supplies a reliable client address in the last X-Forwarded-For entry and direct untrusted access is prevented. Otherwise users may share the proxy's rate limits. Configure appropriate edge limits for your audience.

## Operator tasks before external use
The included privacy, terms and support content is draft copy. Add the publisher name, contact method, actual hosting and retention details, age policy and any other applicable disclosures. Edit both the standalone pages and the pages object in index.html, then copy that file into the mobile project as game.html before building. Change the service worker cache version after static edits. Confirm the public pages at /privacy, /terms, /support and /delete. The last page links to the account controls. Test with a disposable account. No email reset or support desk is connected.

Use the Railway service shell with the existing DB_PATH. Review reports regularly. These commands operate on real accounts when run on a live service. Suspend only after reviewing the report.

    node admin.mjs reports
    node admin.mjs suspend USERNAME
    node admin.mjs restore USERNAME
    node admin.mjs resolve USERNAME

Suspension ends sessions and removes the player from rankings. Restore before handling a suspended player's verified account deletion. The basic name filter and rate limits are not comprehensive anti-abuse protection. Verify provider logs, backup retention, operator access and incident procedures before opening registration broadly.

## Test the release
Check Daily and World on two phones. Test sign-in after recovery, old session rejection, report handling and account deletion. Check your first score again after a restart. Practice is stored on the device and can be cleared separately. Signed mobile builds need the matching HTTPS origin and this server version. Never distribute the database or include credentials in a release ZIP.
