# Privacy policy of SplitViewNavigator

Last change: 31 December 2026.

**In short: SplitViewNavigator has no server. What it reads about your tabs is used
on your device, to show the list and move the tabs, and is never sent to the
developer or sold.**

## What it reads

- **The open tabs**: title, address, icon, position, and whether they are active, pinned, playing a sound, muted, in a group or in a split view. They are needed to draw the list, search it and put a tab on the side you choose. They are read while the extension works, and not saved.
- **The address of a link**, only when you choose "Open link in the other pane" on it. It is used to open that link, and not saved.
- **The position and size of the browser windows**, to place the list beside the browser.

It does not read the content of the pages, what you type in them, your browsing
history, your passwords or your cookies.

## What it saves

On your device only, in the storage of the extension:

- your settings: the theme, what to do with a replaced tab, the side and the width of the list;
- which tab is locked in its pane, as a number that the browser gives to it, without its title or address;
- which list windows are open, and the position the browser had before, to give it back.

The browser deletes all this when you remove the extension.

## What goes over the network

The extension sends nothing to its developer. It has no analytics, no
advertising and no code loaded from elsewhere.

To show the icon of a tab, the browser loads it from the address given by the site
of that tab. If the icon is not already in the cache of the browser, that site
receives a normal request for an image, as when you visit it. For incognito tabs, which
the extension sees only if you allow it, no icon is asked for: the list shows a letter.

## Sharing

No data is sold, or shared with anyone. No data is used for anything other than the
single purpose of the extension: to show the open tabs and arrange them in the
split view.

The use of information received from Google APIs will adhere to the
[Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/),
including the Limited Use requirements.

## Permissions

| Permission | Why |
|---|---|
| `tabs` | To read titles, addresses and icons of the open tabs |
| `sidePanel` | To show the list also in the side panel |
| `contextMenus` | For "Open link in the other pane" in the menu of the links |

## Changes and questions

Changes to this page are published here, with their date and history. For
questions, open an issue at
<https://github.com/ngshya/SplitViewNavigator/issues>. Issues are public: do not
write personal data in them.
