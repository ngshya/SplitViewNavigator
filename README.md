# SplitViewNavigator

![The list of the tabs beside a split view with Wikipedia and OpenStreetMap](docs/store/images/promo-marquee.jpg)

A tab panel for Brave and Chrome that puts any tab on either side of the split
view with **one click**.

**[Install it from the Chrome Web Store](https://chromewebstore.google.com/detail/splitviewnavigator/ffdphmhbnpcodkphhfpibdgifnadloch)**, for Chrome and Brave.

Click the icon in the toolbar: the list of the tabs opens in a narrow window
beside the browser, which fills the rest of the screen. Click it again to close
the list and give its place back. Drag the edge between the two windows to change
the width of both. If you prefer the side panel of the browser, right click the
icon and open it from there: it cannot be narrower than 360 pixels.

**Tiling window managers.** The extension may interfere with them, because both place
the windows. When it notices one, it leaves the windows to it, and the starting width
may not hold. See [what to expect, with AeroSpace as an example](docs/TILING-WINDOW-MANAGERS.md).

**Two clicks on macOS.** There a window that is not in use does not see the mouse, so the
first click on the list only wakes it. An extension cannot change this. A small separate
app can: see [HoverFocus](extras/hover-focus/README.md).

![Choosing the side of a tab from the list](docs/store/images/screenshot-2.jpg)

Each tab has these controls:

| Control | What it does |
|---|---|
| ◧ ◨ | Puts the tab on the left or on the right of the split view. The tab it replaces stays open. Without a split view, creates one with the active tab |
| Click on the row | Opens the tab. If it belongs to a split view, brings the split view back |
| Double click on the row | Dissolves the split view and opens the tab in the full window |
| Speaker | Silences a tab that plays a sound, or lets it play again. It takes the place of the icon |
| ✕ | Closes the tab |
| Drag | Changes the order. The two tabs of a split view move together |

**Active tab.** The second line of buttons enlarges the active tab to the full window, reloads it
or silences it. After enlarging, the side button of the other tab brings the split view back.

**Lock.** The padlock in the same line keeps the active tab in its pane. From then on what you
open goes in the other pane: tabs clicked in the list, new tabs, and links from other
apps. Press it again to unlock. A plain click on a link inside the locked page still changes
that page.

**New tab.** The first line of buttons opens a new tab: in the full window with the plus,
or directly on the left or on the right of the page you are reading. Its last button opens
a new incognito window.

The field at the top searches titles and addresses. Esc empties it.

**Keyboard.** Ctrl+Shift+Y, or Command+Shift+Y on macOS, goes to the list, and the same
keys go back to the page. Write to search or use the arrows, then press Enter. You can
choose other keys from the settings.

**Links.** Right click on a link and choose **Open link in the other pane**. The
page you are reading stays where it is, and the link opens beside it. This works
also when the panel is closed.

![The entry in the menu of a link](docs/store/images/screenshot-3.jpg)

A link that asks for a new tab opens in the same side of the split view, instead
of covering it. The page it came from stays open as a normal tab.

**Settings**, behind the button near the search:

- *Theme*: Auto follows the browser, or Light, Dark and Black.
- *When a link replaces a page*: keep the old tab open outside the split view, or close it. Pinned tabs are never closed.
- *Side of the list window*: left or right of the browser. It changes at once.
- *Starting width*: how wide the list opens the next time, from 100 to 800 pixels.
- *Shortcut for the list*: opens the page of the browser where you choose the keys.

![The black theme and the settings](docs/store/images/screenshot-4.jpg)

## Install

It needs a browser based on Chromium 155 or later (see `brave://version` or
`chrome://version`).

**From the store**, with automatic updates: open the
[page of SplitViewNavigator](https://chromewebstore.google.com/detail/splitviewnavigator/ffdphmhbnpcodkphhfpibdgifnadloch),
add it to the browser, then pin its icon to the toolbar and click it.

**By hand**, from the files of a release:

1. Download the zip from the [last release](https://github.com/ngshya/SplitViewNavigator/releases/latest) and unpack it in a folder that you will keep.
2. Open `brave://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the folder.
4. Pin the icon to the toolbar and click it.

To update by hand, replace the content of the folder and press the reload arrow of the
extension.

## Privacy

The extension has no server, and sends nothing to its developer. It asks for three
permissions: `tabs`, to read titles, addresses and icons, `sidePanel`, and
`contextMenus`, for the entry in the menu of the links. It cannot read the content
of the pages. The icons are loaded from the addresses that the sites
give, as the browser does, so a site may receive a request for its icon.
The whole text is in the [privacy policy](PRIVACY.md).
To report a security problem in private, see the [security policy](SECURITY.md).

## Development

Node.js 22.18 or later.

```bash
npm ci
npm run check      # types, lint and rules, in a few seconds
npm run test:e2e   # the built extension in a real Chromium
npm run build      # writes dist, to be loaded unpacked
```

The browser tests need Chromium once: `npx playwright install chromium`. To use one
that you already have, set `CHROMIUM_PATH`.
How the code is organised and which rules it follows: [AGENTS.md](AGENTS.md).

## License

The extension is free for everyone, also at work. The code is free for purposes that are
not commercial, and what you share from it must come with its source code and the same
[license](LICENSE). For commercial use of the code, ask first:
[how you may use it](LICENSING.md). The images that show pages of other sites have [their own terms](docs/store/PUBLISHING.md#the-images).
