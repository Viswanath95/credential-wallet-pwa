# Sandbox Wallet: Verifiable Credential Wallet PWA

A Progressive Web App where a test user views simulated identity credentials (a mock Aadhaar, eKYC profile, PAN and driving licence) and securely reveals sensitive values. Built as the Frontend Developer assignment for the UIDAI Sandbox.

> **All identity data in this project is fake** and exists only for Sandbox testing.

![Credential dashboard](docs/screenshots/01-dashboard.png)

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Demo scenarios](#demo-scenarios)
- [Screenshots](#screenshots)
- [Project structure](#project-structure)
- [Part 1: Dashboard and state management](#part-1-dashboard-and-state-management)
- [Part 2: SecureDataMask and accessibility](#part-2-securedatamask-and-accessibility)
- [Part 3: Offline support and automated testing](#part-3-offline-support-and-automated-testing)
- [Security notes](#security-notes)
- [Assumptions and limitations](#assumptions-and-limitations)

---

## Features

- Responsive credential dashboard: 1 column on phones, up to 3 on desktop
- Redux Toolkit state management with explicit **Loading**, **Error** and **Empty** states
- Reusable `SecureDataMask` component: masked by default (`XXXX-XXXX-1234`), **Tap to Reveal**, automatic re-mask after **10 seconds**
- WCAG-minded accessibility: keyboard operable, ARIA attributes, screen-reader announcements, visible focus, 44 px touch targets, dark mode, reduced motion
- Installable PWA with a vanilla Service Worker that serves the last known credential list when offline
- 27 automated tests with Jest and React Testing Library, including fake-timer tests for the security timeout

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19 + TypeScript |
| Build tool / dev server | Vite |
| State management | Redux Toolkit + React Redux |
| Mock API | Custom Vite plugin serving `GET /api/credentials` |
| Offline | Vanilla Service Worker + Cache Storage |
| Testing | Jest, React Testing Library, user-event, jest-dom (Babel for transpiling) |
| Styling | Plain CSS with CSS variables |

## Getting started

**Requirements:** Node.js 20 or newer, npm.

```bash
git clone https://github.com/YOUR-USERNAME/credential-wallet-pwa.git
cd credential-wallet-pwa
npm install
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server at http://localhost:5173 (mock API included; Service Worker off) |
| `npm test` | Run all 27 tests |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build at http://localhost:4173 (Service Worker on) |

## Demo scenarios

The mock API can simulate every UI state. Add a query parameter to the URL, or use the links in the page footer.

| URL | Result |
| --- | --- |
| `/` | 4 credentials load after ~800 ms |
| `/?scenario=empty` | Empty state ("No credentials yet") |
| `/?scenario=error` | Error state with a **Try again** button |
| `/?scenario=slow` | Loading state held for 3 seconds |

## Screenshots

| Masked (default) | Revealed, with countdown |
| --- | --- |
| ![Masked](docs/screenshots/01-dashboard.png) | ![Revealed](docs/screenshots/02-revealed.png) |

| Loading | Empty | Error |
| --- | --- | --- |
| ![Loading](docs/screenshots/03-loading.png) | ![Empty](docs/screenshots/04-empty.png) | ![Error](docs/screenshots/05-error.png) |

| Offline (served from cache) | Mobile |
| --- | --- |
| ![Offline](docs/screenshots/06-offline.png) | ![Mobile](docs/screenshots/07-mobile.png) |

**All tests passing**

![Tests](docs/screenshots/08-tests.png)

## Project structure

```
credential-wallet-pwa/
├─ mock/
│  ├─ credentials.ts          # fake credential data
│  └─ mockApiPlugin.ts        # Vite plugin: GET /api/credentials (+ scenarios)
├─ public/
│  ├─ sw.js                   # Part 3: Service Worker
│  ├─ manifest.webmanifest    # PWA manifest
│  └─ icon.svg
├─ src/
│  ├─ api/credentialsApi.ts   # fetch wrapper, error handling, cache detection
│  ├─ store/
│  │  ├─ credentialsSlice.ts  # Part 1: slice + async thunk
│  │  ├─ index.ts             # store factory
│  │  └─ hooks.ts             # typed useAppDispatch / useAppSelector
│  ├─ components/
│  │  ├─ CredentialDashboard.tsx  # Part 1: chooses Loading / Error / Empty / list
│  │  ├─ StateViews.tsx           # Loading, Error and Empty UIs
│  │  ├─ CredentialCard.tsx
│  │  ├─ SecureDataMask.tsx       # Part 2
│  │  └─ __tests__/               # Part 3: component tests
│  ├─ hooks/useOnlineStatus.ts
│  ├─ utils/mask.ts           # masking logic
│  ├─ serviceWorkerRegistration.ts
│  ├─ App.tsx, main.tsx, styles.css, types.ts
└─ jest.config.cjs, babel.config.cjs, vite.config.ts
```

## Part 1: Dashboard and state management

**Files:** `src/store/credentialsSlice.ts`, `src/components/CredentialDashboard.tsx`, `src/components/StateViews.tsx`

- **Redux Toolkit:** a `createAsyncThunk` called `loadCredentials` calls `GET /api/credentials`. The slice stores `items`, `status`, `error`, `source` (network or cache) and `cachedAt`.
- **One `status` field** (`idle | loading | succeeded | failed`) instead of separate `isLoading` / `isError` booleans. Separate flags can contradict each other (both true at once); a single field makes impossible states impossible, so the UI always shows exactly one state.
- **Three explicit UI states:**
  - **Loading:** skeleton cards (hidden from screen readers) plus a polite "Loading your credentials…" status message
  - **Error:** a `role="alert"` card with the server's message and a **Try again** button
  - **Empty:** a friendly message with a **Refresh** button
- **Resilient API client:** distinguishes network failures (`fetch` throws), HTTP errors (`!response.ok`) and malformed data (`Array.isArray` check), and always turns them into one readable message.
- **No duplicate requests:** the thunk's `condition` option blocks a second request while one is in flight (for example, a double-click on Try again).
- **Responsive grid:** `repeat(auto-fill, minmax(min(100%, 320px), 1fr))`, which needs no media queries.

## Part 2: SecureDataMask and accessibility

**File:** `src/components/SecureDataMask.tsx`

```tsx
<SecureDataMask label="Aadhaar number" value="9876-5432-1234" />
```

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `value` | `string` | required | The sensitive value |
| `label` | `string` | required | Used in labels and announcements |
| `visibleChars` | `number` | `4` | Characters left visible while masked |
| `revealDurationMs` | `number` | `10000` | Time before automatic re-mask |

### Security logic

- The unmasked value is copied into local state **only while revealed**. A `setTimeout` of 10 seconds calls `hide()`, which sets that state back to `null`, so the plain value no longer exists in the component.
- Timer ids live in `useRef` (changing them doesn't trigger a re-render). Old timers are always cleared before new ones start, so revealing again restarts the full 10 seconds.
- Timers are cleaned up when the component unmounts, so no state update happens after it is gone.
- The value is also re-masked when the user switches tab or minimises the app (`visibilitychange`), and when a different `value` prop arrives.
- Masking keeps separators and **fails closed**: a value too short to hide anything is masked completely.

### Accessibility (WCAG)

- **Keyboard:** a native `<button>`, so Tab, Enter and Space work without extra code. Focus stays on the same button when its label changes.
- **ARIA:** `aria-controls` links the button to the value it changes; the component is a `role="group"` labelled by its field name.
- **Screen-reader announcements:** an always-present `role="status"` / `aria-live="polite"` region announces *"Aadhaar number revealed. It will be hidden again in 10 seconds"* and *"Aadhaar number hidden automatically for your security."*
- **Readable masked value:** the `XXXX` text is `aria-hidden`; screen readers hear *"Hidden, ending in 1234"* instead of "X X X X…".
- **Unique button names:** hidden text makes each button's name specific ("Tap to Reveal Aadhaar number"), while still containing the visible text (WCAG 2.5.3, Label in Name).
- **Visual:** `:focus-visible` rings, 44 px minimum touch targets, AA colour contrast, dark mode, and `prefers-reduced-motion` support.
- **Timing (WCAG 2.2.1):** the auto-hide is a security measure that only affects display; the user can re-reveal at any time, so no data or work is lost.

## Part 3: Offline support and automated testing

### Service Worker (`public/sw.js`)

`GET /api/credentials` uses a **network-first** strategy:

1. Try the network.
2. On success, save a copy in Cache Storage (stamped with `X-Cached-At`) and return the fresh data.
3. If the network fails (offline), return the saved copy, marked with `X-Served-From: sw-cache`. The dashboard then shows *"Showing saved data from …"*.
4. If there is no saved copy, return a clear JSON 503 error.

Design details:

- **Network-first rather than cache-first**, because identity data should be as fresh as possible; the cache is only a fallback.
- **The cache is used only when the network fails**, not when the server returns an error (for example a 500). Only successful responses are cached, so an error never overwrites good data.
- **App shell caching:** the HTML, icon and hashed JS/CSS bundles are cached at install time, so the whole app opens offline, not just the data.
- **First visit:** the worker warms the credential cache when it activates, so offline mode works immediately.
- **Logout:** the app can post `CLEAR_CREDENTIAL_CACHE` to the worker to delete cached identity data.
- **Auto refresh:** when the connection returns, the dashboard reloads fresh data automatically.

**Try it:** run `npm run build && npm run preview`, open http://localhost:4173, then in DevTools go to **Network → Offline** and reload.

### Automated tests (27 tests, `npm test`)

The required test lives in `src/components/__tests__/SecureDataMask.test.tsx`: *"reveals on click, then re-masks automatically after 10 seconds"*.

1. `jest.useFakeTimers()`
2. Render `<SecureDataMask />` and click **Tap to Reveal**
3. Assert the full value is shown
4. Advance 9,999 ms and assert it is still shown
5. Advance 1 more ms (inside `act()`) and assert `XXXX-XXXX-1234` is back and the full value is gone from the DOM

| Suite | Covers |
| --- | --- |
| `SecureDataMask.test.tsx` (10) | Masked default, the 10 s re-mask, live-region announcements, keyboard and focus, `aria-controls`, manual hide, timer restart, tab hidden, cleanup on unmount, custom duration |
| `CredentialDashboard.test.tsx` (4) | Loading → list, Empty state, Error state and retry, cached-data banner |
| `credentialsSlice.test.ts` (5) | Initial state, success, failure, duplicate-request guard, clear on logout |
| `mask.test.ts` (8) | Masking formats and edge cases |

Tests query elements by role and accessible name, the way assistive technology finds them, so they also check accessibility.

## Security notes

This is a Sandbox demo. In production I would:

- Return **only masked values** from the list API, and reveal through a separate authenticated endpoint (for example step-up OTP or biometric) that returns the value just in time.
- Avoid caching sensitive values offline, or encrypt them (WebCrypto with a non-extractable key in IndexedDB), and clear all caches on logout.
- Add a strict Content Security Policy, and send `Cache-Control: no-store` on sensitive endpoints.
- Log reveal events for auditing.

## Assumptions and limitations

- **No login screen.** The assignment focuses on the dashboard, so a mock signed-in test user is shown.
- **The mock API runs inside the Vite server** (`npm run dev` / `npm run preview`). A static host such as GitHub Pages would need a real or static API.
- **The Service Worker registers only in production builds**, so it doesn't interfere with hot reload during development.
- **Mock data only.** No real Aadhaar or UIDAI services are called.