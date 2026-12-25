# Animavita Web architecture upgrade

This file tracks the remaining Web architecture work. The scope is the Web app in
`apps/web`; database migrations and the Mobile app are outside this pass.

## Starting point

- Branch: `feat/web-quality-gates`
- Starting head: `cfb8548` (`README` screenshots and demo GIFs)
- Completed before this pass: Web quality gates, API client, Cookie session/CSRF,
  and Query migration for Pets, Adoption, Community, FollowUps and Notifications.
- `pnpm verify` and `pnpm build:web` passed before this pass.

## Revised plan

1. **Chat data layer**
   - Add `features/chat` API, query keys, queries and mutations.
   - Cache conversations and messages by conversation id; use the shared
     conversation query for the header badge and entry-point creation mutations.
   - Poll only the resources needed by the mounted view. Reading messages marks a
     conversation read on the server, so keep the shared conversation cache in
     sync after message reads and invalidate messages/conversations after send.
   - Preserve scroll-to-bottom only for initial load and message growth.
2. **Reports and Admin**
   - Add shared report APIs/queries/mutations, then Admin pet/post queries and
     moderation mutations.
   - Replace the `reports-updated` custom event with the shared pending-count
     query. Invalidate cache domains according to their real dependencies:
     resolving a report may affect community content; deleting a post may affect
     reports; deleting a pet affects pet/adoption data. Pet deletion does not
     invalidate reports or posts.
3. **Media upload**
   - Add one validated `uploadImage` API and `useUploadImageMutation` composable.
   - Use it from PetForm, PostForm and FollowUps with consistent type/size rules,
     pending state, error handling and Cookie/401 behavior.
4. **Contracts and documentation**
   - Share Web-consumed Chat, report and upload response types through
     `@animavita/types`, without renaming the repository's existing domain debt.
   - Add ADR 0009 for feature-based Query keys, cache ownership and invalidation.
   - Update this progress file as items land.
5. **Verification and browser E2E**
   - Include backend e2e in the `Run verification` workflow.
   - Add a Web browser E2E suite separate from the Mobile Maestro suite, covering
     Cookie session restore/logout and the migrated key flows against a real
     backend. Keep credentials and local infrastructure out of source control.
   - Run `pnpm verify`, `pnpm build:web`, backend e2e and Web E2E before closing the
     pass. Branch protection is a repository setting; verify it through GitHub
     when permissions are available and record anything that cannot be changed.

## Design changes from the previous plan

- Account for the existing read-on-GET message endpoint in Chat cache updates.
- Scope Admin invalidation by actual entity dependencies instead of clearing all
  three domains after every mutation.
- Put upload validation at the shared API boundary rather than duplicating it in
  page components.
- Share concrete DTOs first; add OpenAPI generation only when a generated client
  or external consumer needs it.
- Separate backend/Web E2E jobs from Mobile smoke tests and make backend e2e part
  of the required verification workflow.

## Deferred

- Deriving the adoption detail `applied` flag from the API. The detail endpoint
  still does not expose it, so it remains page-local for now.
- Adding a dedicated chat-unread-count endpoint. Until then the header derives its
  badge from the cached conversation list.

## Status

- [x] Chat data layer: conversation/message queries, shared unread derivation,
  create/send mutations, active-conversation polling and route-keyed message cache.
- [x] Reports and Admin: shared pending-count query replaces the custom event;
  reports, Admin pets/posts and moderation mutations are in feature modules.
- [x] Media upload: `uploadImage` + `useUploadImageMutation` used by PetForm,
  PostForm and FollowUps with one type/size validation path.
- [x] Contracts and ADR 0009: Chat, report, Admin read-model and upload contracts
  live in `@animavita/types`; Query/cache ownership is documented.
- [x] Backend e2e in `Run verification`: the verification workflow now runs backend
  e2e and browser e2e. The backend e2e Jest timeout is 60 seconds so Windows and
  memory-replica-set startup do not trip the old 5 second default.
- [x] Web browser E2E: Playwright drives installed Chrome against a seeded,
  disposable MongoDB replica set and real Nest API. The runner tears down both
  servers even when Playwright's Windows worker leaves an open handle.
- [x] Final local verification (2026-12-23):
  - `pnpm verify`: backend 198, mobile 283, web 113 tests; typecheck and lint pass.
  - `pnpm build:web`: passes.
  - backend e2e: 37 tests pass.
  - Web browser e2e: 4 journeys pass in 1.3 minutes.

## External follow-up

- Push the branch and confirm the new `Run verification` run on GitHub. No push or
  PR was created in this pass.
- Set `Run verification` as a required status check in branch protection. The
  local environment does not have `gh`, so repository settings could not be read
  or changed from here.
- Corepack could not fetch the pinned pnpm 12.18.0 in this restricted environment;
  the same root scripts were executed locally with the cached pnpm 11.25.0 and
  `verifyDepsBeforeRun=false`. CI still installs/uses the pinned packageManager
  version from `package.json`.
