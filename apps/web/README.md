# Animavita Web

Vue 3 + TypeScript + Vite client for Animavita.

## Architecture

- `src/api.ts` is the transport layer: base URL, timeout/error classification,
  in-memory access token, Cookie session refresh and multipart upload.
- `src/features/<feature>/api` contains resource calls and query-key factories.
  `composables` contains Vue Query hooks and cache invalidation; `types` re-exports
  shared wire contracts where available.
- `src/shared/api/query-client.ts` sets cache defaults. Authentication changes
  clear the cache so server data never crosses accounts.
- Pages own view state and call feature hooks. They do not call `request()` or
  `upload()` directly.
- Session design is documented in ADR-0008 and Query/cache ownership in ADR-0009.

## Commands

Run from the repository root:

```sh
pnpm web dev
pnpm web check-types
pnpm web lint
pnpm web test
pnpm build:web
pnpm test:web:e2e
```

`test:web:e2e` starts a disposable MongoDB replica set through the backend
fixture and a local Vite server, then drives the installed Chrome browser with
Playwright. It covers Cookie session restore/logout, adoption, follow-up upload,
Chat polling, community interactions, notifications and Admin moderation. It
requires Google Chrome in its standard install location (the GitHub Ubuntu
runner includes it), so no Playwright browser download is needed. The suite does
not use the Mobile Maestro emulator.

Web server state and cache invalidation rules are in
[`docs/adr/0009-web-query-cache.md`](../../docs/adr/0009-web-query-cache.md).
