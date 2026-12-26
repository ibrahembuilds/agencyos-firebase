# Security

## Report a problem

Please report it privately: on GitHub, open this repository's **Security** tab and choose
**Report a vulnerability**. Don't open a public issue, because installations hold the data of other
people's clients.

Describe what someone could do, and the steps to do it. Fixes go into the latest version on `main`.

## How AgencyOS protects data

- The database decides who sees what, not the app. Row-level security limits every table to the
  team, and some to its admins. The tests in `supabase/tests` check that on every change.
- Visitors can't read any table. They reach the portfolio and the forms through a few database
  functions that return only what is meant to be public.
- The first person to sign up becomes the owner. After that, the database rejects everyone without an
  invitation. Invitations work once, for 7 days and for one email address, and the database only
  stores a hash of their secret.
- Someone who is removed from the team loses access at once, also where they are still signed in.
- Live updates only say that something changed, not what. Only the team can subscribe to them.
- Files sent through a form are private. The team opens them through links that expire.

## What to know when you run it

- **Create your account right after you install.** Until then, anyone who finds the address can.
- **Members see all clients, leads and project budgets.** There are no permissions per project. Only
  invoices, settings and invitations are limited to admins.
- **Public forms have no rate limit and no CAPTCHA.** Anyone can send many leads or files, which
  uses up your Supabase storage. Both are on the [roadmap](docs/ROADMAP.md).
- **Use only the publishable key.** Supabase's secret key bypasses every rule above.
- The other pages can't be shown inside other websites when you use the included Docker image. On
  other hosts, set `Content-Security-Policy: frame-ancestors 'self'` yourself, except for
  `/forms/*` and `/contact` if you embed those.
