# Web server state lives in feature-scoped Query caches

The Web app previously mixed page-local arrays, direct `request()` calls, a
small `useAsync` helper and a Pinia store for notifications. That made loading,
refresh and cross-component invalidation depend on each page's implementation.
The authentication migration already clears client state when the account
changes (ADR-0008); the remaining Web resources now need one owner for server
state.

## Decision

- Use TanStack Vue Query as the only cache for server state. Feature folders own
  their API functions, query keys, queries and mutations under
  `src/features/<feature>`.
- Query keys describe resource identity, not component location. A feature
  exports one key factory; related features import that factory instead of
  spelling cache prefixes inline.
- Share a query when multiple mounted components read the same resource. The
  conversation list is authoritative for both the Chat page and header badge;
  notification unread count and pending report count follow the same rule.
- Keep ephemeral UI state in components. Input drafts, open dialogs, selected
  tabs and the adoption detail's `applied` flag are not server cache entries.
- Poll at the narrowest mounted scope that needs near-real-time updates. Chat
  polls its active message feed and conversation list every five seconds; the
  header falls back to a sixty-second list refresh outside Chat. Background
  tabs pause because TanStack Query stops non-background refetch intervals and
  refetches on focus where configured.
- Treat read side effects explicitly. Listing messages marks a conversation read
  on the backend, so the message query patches that conversation's cached
  `unreadCount` to zero after a successful read. The conversation list poll then
  reconciles ordering and summaries.
- Mutations invalidate by dependency, not by broad domain name. Sending a chat
  message invalidates that message list and conversations. Removing a reported
  post/comment invalidates reports, community data and the Admin posts read model.
  Deleting a pet invalidates pet, Admin pet and adoption caches; it does not
  touch reports or posts because pets are not report targets.
- Optimistic updates are limited to transitions whose result is fully known
  from the request (report handling and adoption state changes). They snapshot
  previous data, roll back on error, and settle by invalidating so the server
  remains authoritative.
- Login, logout and unauthorized-session handling clear the entire Query cache.
  This preserves the account-isolation guarantee established by Cookie
  authentication.

## Consequences

- Pages no longer maintain manual loading/error/refetch flags or synchronize
  sibling components through custom DOM events.
- Cache invalidation is visible in one mutation definition per feature and can
  be unit-tested with a real `QueryClient`.
- Query functions must use request parameters from their key closures. Data for
  different ids stays isolated by construction, which removes route-switch races
  from message fetching.
- Polling is not a replacement for push updates. The five-second chat interval
  remains a deliberate compatibility choice until a push transport exists.
- Shared DTOs in `@animavita/types` define the wire boundary for migrated
  features. A future OpenAPI generator can be added when an external client
  needs generated code; it is not required to keep these Web contracts honest.
