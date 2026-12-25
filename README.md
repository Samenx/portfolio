# SAMEN-PC Portfolio

The portfolio of Ahmad Omar Abu Elsamen, built as a working Windows XP desktop.
In a hurry? Choose **Recruiter** on the sign-in screen, or add `#professional` to
the address, for everything on one plain page.

## Run it

```bash
pnpm install
pnpm dev         # site, API and database together
pnpm test        # API tests
pnpm typecheck
pnpm build
```

Nothing else needs installing. Without a `DATABASE_URL`, the site runs an embedded
Postgres and keeps its data in `./.data`.

## Where things live

| Path | What it is |
| --- | --- |
| `artifacts/samen-pc-portfolio/src/shell` | Boot, sign-in, desktop, windows, taskbar, Start menu |
| `artifacts/samen-pc-portfolio/src/apps` | One component per program |
| `artifacts/samen-pc-portfolio/src/os` | Window manager, file system, settings, sounds, API client |
| `artifacts/samen-pc-portfolio/src/ui/icons.tsx` | Every icon, drawn as SVG |
| `server/` | The whole API: `handler.mjs` (routes), `db.mjs` (tables), `content.mjs` |
| `api/`, `netlify/`, `artifacts/api-server` | Thin entry points that mount `server/` on each host |
| `content/portfolio-content.json` | The content a new database starts with |

To add a program: describe it in `src/os/apps.ts`, then map its component in
`src/apps/index.tsx`.

## Edit the content

Open **Computer Management** (Start, All Programs, System Tools, or type
`samen-admin` in the Command Prompt) and sign in. You can edit the profile, CV,
experience, projects, achievements, skills, pictures and extra programs, read messages, reply
to the guestbook, and approve paintings.

On your own computer the password is `2005`. In production there is no default:
sign-in stays closed until both admin variables below are set.

## Deploy on Vercel

Set these under **Project Settings, Environment Variables**:

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Guestbook, messages, high scores, paintings, visitor counter and content. Any Postgres works; Vercel's Storage tab can create one. |
| `ADMIN_PASSWORD` | Signing in to Computer Management |
| `ADMIN_SESSION_SECRET` | Signing the session cookie. Use at least 32 random characters. |
| `GITHUB_REPOSITORY`, `GITHUB_TOKEN` | Optional. Saves content to this repository when there is no database, and supplies the latest saved content the first time a database is used. |

The tables are created on the first request. With no database the site still works:
content loads from GitHub or the built-in copy, guestbook notes stay in the
visitor's browser, and the contact form offers their own mail program.

`render.yaml` and `netlify.toml` hold the same setup for Render and Netlify. The
GitHub Pages workflow publishes the site only, with no server.

## Links worth sharing

Add `#open=` and a name to open something directly: `#open=seer`, `#open=cv`,
`#open=experience`, `#open=achievements`, `#open=guestbook`.
