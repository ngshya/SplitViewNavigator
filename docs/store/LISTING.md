# Chrome Web Store: what to write in each field

Copy the texts as they are. When the extension changes, change them here first.
How to publish is in [PUBLISHING.md](PUBLISHING.md).

The page of the extension: <https://chromewebstore.google.com/detail/splitviewnavigator/ffdphmhbnpcodkphhfpibdgifnadloch>

## Store listing

**Name** and **summary** come from the manifest:

> SplitViewNavigator

> A tab panel that puts any tab on either side of the split view with one click.

**Description**

```text
See all your open tabs in a slim list, and put any of them on the left or on the right of the split view with one click.

Split view is great until you want to change one of the two pages. SplitViewNavigator makes that a single click: every tab in the list has a button for the left side and one for the right side.

WHAT YOU CAN DO
• Put any tab on either side of the split view. The tab it replaces stays open.
• Start a split view from the list, with the tab you are reading.
• Lock one page in its pane: new tabs, and links from other apps, open in the other one.
• Open a new tab directly on the left or on the right, or a new incognito window.
• See which tabs play a sound and silence them with one click.
• Right click on a link and open it in the other pane, without losing your place.
• Go back to a split view with one click, or enlarge one of its two tabs to the full window.
• Do it all from the keyboard, with a shortcut of your choice: go to the list, search, press Enter.
• Search the tabs by title or address, drag them in the order you like, close them.

A LIST THAT STAYS OUT OF THE WAY
• Click the icon: the list opens in a narrow window beside the browser, which makes room for it. Click again and the room is given back.
• On the left or on the right, as wide as you like.
• Prefer the side panel of the browser? Right click the icon and open it from there.
• Themes: automatic, light, dark and black.

PRIVATE BY DESIGN
• No account, no server, no analytics, no advertising.
• It cannot read the content of your pages.
• What it reads about your tabs stays on your device.
• Free, with public source code.

GOOD TO KNOW
• It needs Chrome 155 or later, or a browser based on the same version of Chromium.
• With a tiling window manager, the place and the width of the list may be decided by the manager.

Code, help and ideas: https://github.com/ngshya/SplitViewNavigator
```

| Field | Value |
|---|---|
| Category | Tools, or the nearest one about tabs and productivity |
| Language | English |
| Homepage | `https://github.com/ngshya/SplitViewNavigator` |
| Support | `https://github.com/ngshya/SplitViewNavigator/issues` |
| Mature content | No |

**Images**, all in [images](images):

| Field | File | Size |
|---|---|---|
| Store icon | [`public/icons/128.png`](../../public/icons/128.png) | 128x128 |
| Screenshots, in this order | `screenshot-1.jpg` to `screenshot-5.jpg` | 1280x800 |
| Small promo tile | `promo-small.jpg` | 440x280 |
| Marquee promo tile | `promo-marquee.jpg` | 1400x560 |

## Privacy practices

**Single purpose**

```text
Shows the open tabs in a list and lets the user arrange them in the split view of the browser.
```

**Justification of the permissions**

`tabs`

```text
The list shows the title, address and icon of the open tabs, and the user searches them by title or address. Without this permission the browser does not give these values. They are used on the device, and are neither saved nor sent.
```

`sidePanel`

```text
The user can open the same list in the side panel of the browser, instead of in its own window.
```

`contextMenus`

```text
Adds one entry to the menu of the links, "Open link in the other pane", which opens the link beside the page the user is reading.
```

**Remote code**: No, I am not using remote code.

**Data usage**: tick **Web history** only. The extension reads the titles and
addresses of the open tabs. It uses them only on the device, but the
[policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)
asks to declare also what never leaves it. Then tick the three certifications: no
sale to third parties, no use outside the single purpose, no use for
creditworthiness or lending. All three are true.

**Privacy policy**

```text
https://github.com/ngshya/SplitViewNavigator/blob/main/PRIVACY.md
```

## Notes for the reviewer

```text
1. Open three or more tabs with normal web pages.
2. Click the icon of the extension: the list opens beside the browser.
3. In the list, press the left or right button of a tab: a split view opens with that tab on that side.
4. Right click on a link in a page and choose "Open link in the other pane".
5. Click the icon again: the list closes and the browser takes its place back.
No account is needed.
```
