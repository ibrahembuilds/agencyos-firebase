# Contributing

Thank you for helping. For anything bigger than a small fix, open an issue first, so that we agree
on the direction before you spend time on it. What you contribute falls under the [MIT license](LICENSE).

## Set up

You need Node.js 22.12 or newer and Docker.

```bash
npm install
npm run setup    # starts a local Supabase and connects the app to it
npm run demo     # optional: example data
npm run dev      # http://localhost:8080
```

## Commands

| Command            | What it does                                                            |
| ------------------ | ----------------------------------------------------------------------- |
| `npm run check`    | Lint, types, unit tests and build. Run this before you push.            |
| `npm run test:db`  | Tests who can read and change what in the database.                     |
| `npm run test:e2e` | Tests the app in a real browser. Needs an empty database, see below.    |
| `npm run format`   | Formats the code.                                                       |
| `npm run db:reset` | **Erases** the local database and creates it again from the migrations. |
| `npm run db:types` | Updates `src/lib/database.types.ts` after a change to the database.     |

Before the first `npm run test:e2e`, run `npx playwright install chromium`. The browser tests create
the owner account themselves, so run `npm run db:reset` before each run. Stop `npm run dev` too, as
they use the same port.

## Where things are

| Folder                | Contents                                                                      |
| --------------------- | ----------------------------------------------------------------------------- |
| `src/pages`           | One file per page.                                                            |
| `src/components`      | Parts of pages. `ui` holds the [shadcn/ui](https://ui.shadcn.com) components. |
| `src/data`            | Everything that reads from or writes to Supabase.                             |
| `src/lib`             | Plain functions, such as money and dates, with their unit tests.              |
| `supabase/migrations` | The database: tables, rules and functions.                                    |
| `supabase/tests`      | Tests of those rules.                                                         |
| `e2e`                 | Browser tests.                                                                |
| `landing`             | The separate marketing page. It isn't part of the app.                        |

## Changing the database

1. Create a migration with `npx supabase migration new what_it_does`. Never edit an existing one:
   it has already run on other people's installations.
2. Apply it with `npx supabase migration up`, then run `npm run db:types`.
3. A new table needs row-level security, and a test in `supabase/tests/access.test.sql` that shows
   that visitors can't read it.
