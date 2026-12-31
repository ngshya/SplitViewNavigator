# SplitViewNavigator: guide for agents and contributors

A Manifest V3 extension for Brave and Chrome: a list of the open tabs, in a
window beside the browser or in the side panel, where one click puts a tab on either side of the split view.

## Branches

- **`develop` is where all the work happens.** Commit there, or on a short branch opened from it.
- **`main` holds only what has been released.** Never commit or push to it. It changes only through a pull request from `develop`, or from `hotfix/*` for an urgent repair, brought back into `develop` right after.
- **Merging into `main` publishes a release by itself.** Do not open or merge that pull request, create tags or publish releases unless the owner has asked for it. See [docs/RELEASING.md](docs/RELEASING.md).

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Installs exactly what is in the lock file |
| `npm run check` | Types, lint and tests of the rules, in a few seconds |
| `npm run test:e2e` | The built extension in a real Chromium, in about 15 seconds |
| `npm run build` | Writes `dist`, to be loaded unpacked |
| `npm run package` | Writes the zip of the release |
| `npm run release:check` | Tells whether the version can be released |

## Map

| File | Content |
|---|---|
| `src/core/planner.ts` | The rules: tabs + action → steps. Pure |
| `src/core/executor.ts` | Runs the steps: queue, fresh data, retries |
| `src/core/restore.ts` | Puts the tabs back when an action fails half way |
| `src/core/rows.ts`, `refresher.ts` | What the list shows, and when it is drawn again |
| `src/core/theme.ts`, `old-tab.ts`, `list-options.ts` | The values of the settings |
| `src/panel/settings.ts`, `theme.ts`, `src/browser/old-tab-store.ts`, `list-options-store.ts` | The settings: the box in the panel, and where they are saved |
| `src/core/tabs-api.ts`, `types.ts` | The door to the tabs, and the shared types |
| `src/browser/chrome-tabs.ts` | The real tabs. The only file that changes them |
| `src/browser/link-menu.ts` | The entry in the menu of the links |
| `src/browser/page-tabs.ts`, `src/core/page-tab.ts` | Keeps the split in view when a page, or another app, opens a tab |
| `src/core/lock.ts`, `src/browser/lock-store.ts`, `locks.ts` | The locked tab: where things open, how it is remembered, when it ends |
| `src/browser/run.ts` | Runs an action from the service worker |
| `src/core/dock.ts` | Where the list and the browser go on the screen. Pure |
| `src/browser/list-window.ts`, `src/panel/follow.ts` | The window of the list: opens and closes it, keeps it beside the browser |
| `src/browser/windows.ts`, `store.ts` | Reads and moves the windows; what is remembered |
| `src/browser/shortcut.ts`, `src/panel/keyboard.ts` | The keys of the shortcut, and the list without the mouse |
| `src/browser/turns.ts` | One change at a time among panels and service worker |
| `src/panel` | The page. `panel.ts` connects the parts, `list.ts` draws, `tools.ts` is the bar of the active tab, `drag.ts` drags |
| `src/background.ts` | Service worker: what works also when the panel is closed |
| `tests/fake-tabs.ts` | An imitation of the tab strip, with a short notation |
| `tests/e2e` | The panel in a real Chromium |
| `scripts` | Build, package, release |
| `extras/hover-focus` | A small macOS app, apart from the extension and never in its package. Its README says why. `swift test` and `scripts/build-app.sh` work only on a Mac |
| `LICENSE`, `LICENSING.md` | The license, written for this project, and its summary. Changing the terms needs the owner's agreement |
| `docs/store`, `PRIVACY.md` | Texts and images for the Chrome Web Store. Update them when permissions, data or features change |
| `docs/icon.svg`, `icon-small.svg` | The drawings of `public/icons`: the small one is for 16 pixels |

[docs/BEHAVIOUR.md](docs/BEHAVIOUR.md) says what the extension does, case by
case, and what the browser was seen to do. Read it before changing a rule.

## Rules

1. Write the test first and see it fail. A rule goes in `src/core`, which never touches `chrome` or the page.
2. When the behaviour changes, update `docs/BEHAVIOUR.md` in the same commit.
3. `FakeTabs` must do what the browser does. When the two differ, fix the fake and add the case to `tests/e2e`.
4. Explicit types everywhere. TSDoc on every module and exported function. Comments say why, not what.
5. Interface, code, comments, documents and commits are in simple English.
6. No dependency at run time. Think twice before one for development too.
7. The same code runs in Brave and Chrome. What one of them lacks must be detected, and the rest must keep working.
8. The version is only in `package.json`. What people will notice goes in `CHANGELOG.md`.
9. Code, documents, commits, pull requests, comments and releases speak only of the change: what it does and why. Leave out credits, signatures, footers and session links of the tools used to write it, also when a tool adds them by default. Commits carry the name of the owner.

## Security and privacy

- Permissions are `tabs`, `sidePanel` and `contextMenus`. Adding one needs the owner's agreement. No access to sites, no content scripts, no requests to servers.
- Titles come from the pages: write them only as text, never as HTML.
- Actions of GitHub are pinned to a commit. Keep it so.
- Nothing personal about the owner or the users goes into files, commits or pull requests.

## Traps already met

- Moving a tab of a split dissolves the split, even when both tabs move together. Dissolve, move, create again.
- The side depends on the order in the strip, not on the order of the ids given to `createSplit`.
- A tab moved away from its group leaves it, and one moved inside a group joins it.
- Rows must keep their element between two draws, or the browser does not report the double click.
- Each version of Playwright brings its own Chromium. Below 155 the browser refuses the extension in silence, so check the version before changing Playwright.
- The service worker cannot read `localStorage`. What it needs is in IndexedDB, because `chrome.storage` would be one more permission.
- `--window-size` and `--window-position` also decide the bounds of the windows opened later. Do not use them in tests of the windows.
- A tiling window manager puts back every window that the extension places. Do not insist: `follow.ts` gives up, and `startTiler` in the tests imitates it.
- On macOS a window that is not in use does not see the mouse, and the first click only wakes it. No extension can change this: see `extras/hover-focus`.
- An extension learns the size of a screen only from a page that is in it, or with one more permission.
- Without a screen the browser says that every window has the focus. Tests record which window is asked for, and the real focus is tried on a virtual screen.
- Two entries of an extension in a menu become a submenu. Keep one.
- Only the full Chromium loads extensions, not the headless shell: the tests use `channel: 'chromium'`.

## A change is finished when

- `npm run check` and `npm run test:e2e` pass, and the documents say what is true now;
- what could not be tried is said plainly, for example "not tried in Brave".
