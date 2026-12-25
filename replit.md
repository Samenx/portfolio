# SAMEN-PC Portfolio

A Windows XP desktop that works as a portfolio. See `README.md` for the layout,
deployment and content editing.

## Run and check

- `pnpm dev`: site, API and database together
- `pnpm test`, `pnpm run typecheck`, `pnpm run build`

## Stack

- pnpm workspaces, Node.js, TypeScript
- Vite and React 19 with plain CSS
- One fetch-style API handler in `server/`, mounted by Vite, Express, Vercel and Netlify
- Postgres through `pg`, or embedded PGlite when `DATABASE_URL` is not set

## Gotchas

- Icons are built in on purpose. Linking to icon sites is what broke them before.
- In production, admin sign-in needs both `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET`.
- Vercel refuses request bodies over 4.5 MB, so uploads are limited to 3 MB.
