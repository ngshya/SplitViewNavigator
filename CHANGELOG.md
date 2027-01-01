# Changelog

What people who use the extension will notice. Each version has its own title,
and the text below it becomes the page of the release.

## 0.8.2

- The two lines of buttons above the list now look the same. The plus opens a new tab in the full window, as the words "New tab" did.

No new permission is needed.

## 0.8.1

- More privacy in incognito: if you allow the extension there, the list no longer asks the sites for the icons of those tabs. It shows the first letter of the title. Before, the request left from the normal profile.

No new permission is needed.

## 0.8.0

- Lock one of the two pages of a split view, with the padlock in the bar. What you open then goes in the other pane: tabs clicked in the list, new tabs, and links from other apps. Press it again to unlock.

No new permission is needed.

## 0.7.0

- A bar for the active tab, under "New tab": enlarge it to the full window, reload it, or silence it. After enlarging, the other tab stays open and its side button brings the split view back.
- The rows have fewer buttons and longer titles. The reload button is now in the bar, and the speaker of a tab that plays takes the place of its icon.

## 0.6.0

- A shortcut to go to the list and back: Ctrl+Shift+Y, or Command+Shift+Y on macOS. You choose other keys from the settings.
- The list works without the mouse: write to search or use the arrows, then press Enter.
- A speaker on the tabs that play a sound: one click silences them, another lets them play again.
- A button to reload a tab without showing it. It appears while the mouse is on the row.
- A button for a new incognito window, at the end of the line "New tab".
- The extension is on the [Chrome Web Store](https://chromewebstore.google.com/detail/splitviewnavigator/ffdphmhbnpcodkphhfpibdgifnadloch), with automatic updates.
- For macOS there is a small separate app, [HoverFocus](https://github.com/ngshya/SplitViewNavigator/tree/main/extras/hover-focus). It wakes the list when the mouse rests on it, so one click is enough. Its icon in the menu bar can be hidden. It is a first version. Download `HoverFocus.zip` below, and see its page for the steps.

No new permission is needed.

## 0.5.3

- A new tab, or a link for the other pane, enters the split view also when another extension shows it a moment later. Before, at times it stayed in the full window.
- A new [license](https://github.com/ngshya/SplitViewNavigator/blob/main/LICENSING.md) instead of MIT. Using the extension stays free, also at work. The code can be used, changed and shared for purposes that are not commercial, and what is shared must come with its source code and the same license. For commercial use of the code, ask first. The versions before keep the MIT license.

## 0.5.2

- A [security policy](https://github.com/ngshya/SplitViewNavigator/blob/main/SECURITY.md) says how to report a security problem in private. The extension itself does not change.

## 0.5.1

- A click on "New tab" opens a new tab in the full window.
- A new tab, or a link for the other pane, now enters the split view also when another extension or the browser shows every new tab at once. Before, it stayed in the full window.

## 0.5.0

- New tab on a side: two buttons above the list open a new tab directly on the left or on the right of the split view. Without a split view, the page you are reading goes on the other side.
- A new icon.
- The extension now has a license, MIT, and a [privacy policy](https://github.com/ngshya/SplitViewNavigator/blob/main/PRIVACY.md).

## 0.4.0

- The list no longer fights with a tiling window manager, such as AeroSpace: when another program places the windows, the extension leaves them there.
- New settings: the side of the list, left or right of the browser, and its starting width.
- The edge between the list and the browser works from both windows: when one changes width or height, the other adapts.
- The list opens with the width in the settings, and no longer with the last one.

## 0.3.0

- The icon now opens the list in a narrow window on the left, and the browser fills the rest of the screen. A second click closes it and gives the place back. The list can be as narrow as you like, and follows the browser when you move it. The side panel is still in the right-click menu of the icon.
- With a split view open, a link that asks for a new tab opens in the same side of the split view, instead of covering it. The page it came from stays open as a normal tab.

## 0.2.0

- Right click on a link and choose "Open link in the other pane": the page stays where it is, and the link opens beside it. It works also when the panel is closed.
- A new setting chooses what happens to the tab that the link replaces: keep it open, or close it.
- The settings, with the theme, are behind the button near the search.

## 0.1.1

- Nothing changes in the extension. The guide for contributors is now in `AGENTS.md`.

## 0.1.0

- A side panel lists the open tabs of the window and follows every change.
- Two buttons on each row put the tab on the left or on the right of the split view, or create it, with one click. The tab that goes out stays open.
- A click opens a tab or brings its split back. A double click on a tab of a split opens it in the full window.
- Themes: Auto, which follows the browser, Light, Dark and Black.
- Close, drag to reorder, and search by title or address.
