# Web session refresh moves to an HttpOnly cookie

The Web client currently stores both its access token and its refresh token in
localStorage, where any XSS can read them. The backend already binds access
tokens to a server-side session, rotates hashed refresh tokens, revokes sessions
on logout and detects refresh-token reuse. We want to keep those session
properties and change only how the Web client receives the refresh token.
Mobile continues to use its Bearer protocol and is deliberately out of scope.

## Decision

- Add Web-only routes under `/api/v1/auth/web/`: `signIn`, `signUp`, `refresh`
  and `logout`. The existing mobile routes under `/api/v1/auth/` keep their
  current request and response contracts.
- On Web sign-in or sign-up, the server sets `animavita_session` and
  `animavita_refresh` as HttpOnly, SameSite=Lax cookies under the
  `/api/v1/auth` path, with Secure enabled when `NODE_ENV=production`. The
  refresh cookie's lifetime follows `JWT_REFRESH_TOKEN_EXPIRATION`. The Web
  response returns the access token and name, but never the refresh token or
  session id.
- The Web client keeps the access token in memory only and uses it as a Bearer
  token for normal API calls. On page reload it restores the session by calling
  the Web refresh route with the cookie. This route is a POST and is
  cookie-authenticated, so it is protected by a double-submit CSRF token: a
  non-HttpOnly `animavita_csrf` cookie (path `/`) plus an `x-csrf-token`
  request header. Web logout requires the access token and the same CSRF token.
  The CSRF cookie is created on Web sign-in and cleared on logout.
- Legacy `token`, `refreshToken` and `sessionId` keys in localStorage are
  removed when the Web client starts. `name` and `role` may remain as UI caches;
  the server still authorizes every request from the session-bound access token.
- Cookie mode assumes Web and API are same-site, as they are in production
  behind Nginx and in development on localhost. A cross-site deployment would
  need a different SameSite/CSRF setup.

We rejected keeping the access token in localStorage because it still exposes a
credential to XSS and does not meet the goal. We also rejected putting the
access token in a cookie, which would require CSRF protection on every
mutating API call. Refreshing on every request was rejected because it would
add a database lookup to every request and make the API client harder to
reason about.

## Consequences

- A page reload costs one refresh request and needs the network. If that request
  fails, the Web client shows the login page, but the server session is not
  revoked and a later refresh can still succeed.
- XSS can still use the in-memory access token while the page is open, but it
  cannot read the long-lived refresh token. The CSRF surface is limited to Web
  refresh and logout; the rest of the API remains Bearer-only.
- Mobile keeps working without protocol changes, so tests must keep exercising
  both the Web cookie path and the Mobile Bearer path.
- Implementing this requires cookie parsing in the backend, CSRF and cookie
  attribute tests, plus tests for rotation, logout revocation and reload-style
  session restoration on the Web side.
