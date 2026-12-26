# AgencyOS

Run your agency from one place that belongs to you: leads, clients, proposals, projects, tasks,
invoices and a public portfolio. You host it, and the data stays in your own
[Supabase](https://supabase.com) project.

![The dashboard with tasks, projects and what is coming up, filled with example data](docs/images/dashboard.png)

|                                    Projects                                    |                                          Proposals                                           |                       Public portfolio                        |
| :----------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------: | :-----------------------------------------------------------: |
| ![A project with its tasks and the team's discussion](docs/images/project.png) | ![Writing a proposal, with the finished document next to the form](docs/images/proposal.png) | ![The portfolio that visitors see](docs/images/portfolio.png) |

## What it does

- **Leads** arrive through your contact form, your portfolio, or forms you build yourself and can
  embed in any website. Turn a lead into a client in one click.
- **Clients** have a status and a log of calls, emails and meetings.
- **Proposals** show the finished document while you write. Print them, save them as PDF, or open
  them in your email app.
- **Projects and tasks** have progress, budgets, priorities and due dates, all in one calendar.
- **Your team** gets accounts of their own. Assign tasks, discuss them, and see each other's changes
  without reloading. You decide who is an admin.
- **Invoices** are numbered for you, and overdue ones stand out.
- **Your portfolio** shows only the projects you choose, in your own colors and with your logo.
- **Your data** can be downloaded as one file whenever you want.

**What it doesn't do:** clients can't sign in. AgencyOS doesn't take payments, send email by itself,
collect signatures or sync with other calendars. The [roadmap](docs/ROADMAP.md) shows what is
planned.

## Try it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer and [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/ibrahembuilds/agencyos-firebase.git
cd agencyos-firebase
npm install
npm run setup
npm run dev
```

Open <http://localhost:8080> and create your account.

`npm run setup` starts a Supabase of your own in Docker, creates the database and connects the app to
it. The first time, it downloads a few GB.

To look around with example data instead, run `npm run demo` before you create an account. It tells
you how to sign in.

## Put it online

### 1. Create the database

Create a project on [supabase.com](https://supabase.com/dashboard). Then, in this folder, after
`npm install`:

```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push --remote
```

The project ref is the part before `.supabase.co` in your project's address.

### 2. Start the app

Copy the settings file, and fill in the project's address and its **publishable** key. You find both
in Supabase under **Settings > API Keys**, or behind the **Connect** button.

```bash
cp .env.example .env
```

Then choose where it runs:

- **Your own server, with Docker:** run `docker compose up -d`. The app is on port 8080. Put a web
  server with HTTPS, such as Caddy, in front of it.
- **Vercel or Netlify:** import your copy of this repository and add the two values from `.env` as
  environment variables. The build command is `npm run build` and the output folder is `dist`.

### 3. Set your address, then create your account

1. In Supabase, open **Authentication > URL Configuration** and set the **Site URL** to your app's
   address, such as `https://app.youragency.com`. Add `https://app.youragency.com/**` to the redirect
   URLs. The links in emails depend on this.
2. **Open your app and create your account right away.** The first account owns the installation.
   After that, people can only join by invitation.

Supabase asks you to confirm your email address. Without an email service of your own, it only sends
to members of your Supabase organization, so sign up with the address you use for Supabase, or
[connect an email service](https://supabase.com/docs/guides/auth/auth-smtp) first.

Made a typo in the address? Delete the user in Supabase under **Authentication > Users** and sign up
again. Never do that later on: it deletes everything in AgencyOS too.

## Invite your team

In AgencyOS, open **Team > Invite**, enter someone's email address and send them the link that
appears. It works once, for 7 days, and only for that address.

|                                                          | Member | Admin | Owner |
| :------------------------------------------------------- | :----: | :---: | :---: |
| Leads, clients, proposals, projects, tasks, the calendar |   ✓    |   ✓   |   ✓   |
| Delete leads, clients, proposals and projects            |        |   ✓   |   ✓   |
| Invoices, settings, services, forms and templates        |        |   ✓   |   ✓   |
| Invite and remove people                                 |        |   ✓   |   ✓   |
| Can't be removed                                         |        |       |   ✓   |

New people confirm their address too, and that email has the same limit as yours: without an
[email service of your own](https://supabase.com/docs/guides/auth/auth-smtp), it only reaches members
of your Supabase organization. Connect one, or turn off **Confirm email** in Supabase under
**Authentication > Sign In / Providers > Email**. An account still needs a valid invitation then.

## Update

Download a backup first, in AgencyOS under **Settings > Backup**.

```bash
git pull
npm install
npx supabase db push --remote
docker compose up -d --build
```

Vercel and Netlify build the app themselves when you update your copy of the repository. For a
Supabase on your own computer, run `npm run setup` again.

<details>
<summary>You installed AgencyOS by pasting the first migration into the SQL Editor</summary>

Supabase doesn't know yet that the first migration ran. Tell it once, before `db push`:

```bash
npx supabase migration repair --status applied 20260712000100 --remote
```

</details>

## How it's built

React, TypeScript, Vite, Tailwind CSS and shadcn/ui, with TanStack Query on top of Supabase for
sign-in, PostgreSQL and files. There is no server of its own: the browser talks to Supabase, and
[row-level security](SECURITY.md) in the database decides who sees what.

## Help and contribute

- Something doesn't work, or you have an idea:
  [open an issue](https://github.com/ibrahembuilds/agencyos-firebase/issues/new/choose).
- You want to change the code: read [CONTRIBUTING.md](CONTRIBUTING.md).
- You found a security problem: report it privately, as [SECURITY.md](SECURITY.md) explains.

## License

[MIT](LICENSE). Use it, change it and share it, also commercially, as long as you keep the license text.
