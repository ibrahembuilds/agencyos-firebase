# Security

## Report a problem

Please report it privately: on GitHub, open this repository's **Security** tab and choose
**Report a vulnerability**. Don't open a public issue, because installations hold the data of other
people's clients.

Describe what someone could do, and the steps to do it. Fixes go into the latest version on `main`.

## How AgencyOS protects data

- The database decides who sees what, not the app. Row-level security limits every table to the
  owner, and `supabase/tests/access.test.sql` checks that on every change.
- Visitors can't read any table. They reach the portfolio and the forms through a few database
  functions that return only what is meant to be public.
- An installation has one account. The first person to sign up becomes the owner, and the database
  rejects everyone after that.
- Files sent through a form are private. The owner opens them through a link that expires.

## What to know when you run it

- **Create your account right after you install.** Until then, anyone who finds the address can.
- **Public forms have no rate limit and no CAPTCHA.** Anyone can send many leads or files, which
  uses up your Supabase storage. Both are on the [roadmap](docs/ROADMAP.md).
- **Use only the publishable key.** Supabase's secret key bypasses every rule above.
- The other pages can't be shown inside other websites when you use the included Docker image. On
  other hosts, set `Content-Security-Policy: frame-ancestors 'self'` yourself, except for
  `/forms/*` and `/contact` if you embed those.
