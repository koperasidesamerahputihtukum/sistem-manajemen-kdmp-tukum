# KOPRIMA Cloudflare Pages Functions

This project requires a Cloudflare D1 database binding named `DB`.

1. Create a D1 database in Cloudflare named `koprima-db`.
2. In the Pages project, open **Settings → Functions → D1 database bindings**.
3. Add binding name `DB` and select the `koprima-db` database.
4. Apply `migrations/0001_init.sql` to that D1 database (D1 → Console → paste SQL).
5. Redeploy the latest Pages deployment.

Do not create the Admin account until the D1 binding and migration are complete. The first successful setup creates the single Admin account. Passwords are PBKDF2-hashed server-side; sessions use an HttpOnly, Secure, SameSite=Strict cookie.
