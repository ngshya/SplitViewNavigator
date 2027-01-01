# Behaviour

What the extension does and why. The tests in `tests/actions.test.ts` follow
the same cases.

Notation, also used by the tests: `l*[ r] c x` is a strip with `l` and `r` in a
split and `l` active. `^` is a pinned tab, `#1` a group. X is the tab clicked.

## The window of the list

The icon opens the list in a window of its own, because the side panel of the
browser cannot be narrower than 360 pixels.

| Situation | What happens |
|---|---|
| Click on the icon, browser of any size and place | The list goes on its side of the screen where the browser is, and the browser fills the rest |
| Browser maximized or in full screen | The same. When the list closes it is again as it was |
| Second click, or the list closed with its own button | The browser takes the place of the list. It does not go back to an earlier size |
| The browser is moved or resized | The list goes beside it, with the same height, also in another screen |
| No place for the list beside the browser | The list stays in the screen and the browser becomes narrower |
| The browser is maximized while the list is open | Both fill the screen again |
| The edge between the two moves, from either window | The other window adapts, and the far edges stay. The list does not go below 100 pixels in this way |
| The far edge of the browser moves | The list stays as it is |
| The height of one changes | The other takes it |
| The list is moved | It goes back beside the browser |
| The browser is closed | The list closes too |

The settings choose the side, left at first, and the starting width, 240 pixels
at first. The side changes at once. The width is for the next opening, and
changing it by hand does not change the setting.

A tiling window manager also places the windows, and the two would go on undoing
the work of each other. The extension gives up, until the list is opened again,
when both windows are moved at once, or when what it placed is put back where it
was twice in three seconds, also by a few pixels: a manager may only want a small
space around the windows. From then on it does not touch the windows, not even
when the list closes. The starting width and the side are then up to the manager:
see [tiling window managers](TILING-WINDOW-MANAGERS.md).

**The shortcut**, Ctrl+Shift+Y at first and Command+Shift+Y on macOS, opens the list
or brings it to the front, ready to search. From the list it goes back to the page, and
the list stays open. The user chooses other keys in a page of the browser, which the
settings open: an extension cannot change them by itself. If another extension already has the
same keys, the shortcut starts without any.

**The keyboard.** The arrows move among the tabs, and Enter opens the chosen one and
goes to the page. Enter in the search opens the first tab found.

Each browser window has its own list. The side panel is still there, in the
right-click menu of the icon.

## Side buttons

| Case | Situation | What happens |
|---|---|---|
| A | No split in view | X joins the active tab, on the chosen side |
| B | A split in view, X outside | X replaces the tab on the chosen side, which stays open |
| C | X is in the split in view | Same side: nothing. Opposite side: the two tabs swap |
| D | X is the active tab, no split | The buttons are disabled |
| E | X is in a split out of view | That split is dissolved, then A or B |

In case B the two tabs normally swap places in the list, so that the order
changes little: `l*[ r] c d x` becomes `l[ x*] c d r`.

When X and the split differ in group or pinned state, X takes those of the
split. The tab that goes out keeps its own and stands next to the split, because
a group is one block: `l*[ r] c d x#1` becomes `l[ x*] r c d`.

At the end X is the active tab.

## New tab

The first line of buttons opens what is not open yet. Above the list there are two such lines,
with the same look and the same columns. The name of each button appears under the mouse.

| Situation | What happens |
|---|---|
| Side button, no split in view | The new tab opens on the chosen side, and the active tab stays on the other |
| Plus | The new tab opens at the end, in the full window. A split view stays as it is, out of view |
| Side button, a split in view | The new tab takes the place of the tab on the chosen side, which stays open right after the split |

It shows the page that the browser gives to the new tabs, and takes the group and
the pinned state of the split. The browser gets the focus, to write an address. A
double click opens one tab only. It enters the split also when something else, such
as another extension, shows every new tab at once: this is true for the links too. If the split cannot be made, the new tab is closed
and the others are put back.

The last button of this line opens a new incognito window. The browser never mixes the
two kinds of tabs, so there is no side to choose. The extension does not see the tabs of
that window, unless the user allows it in the page of the extensions. If the browser does not
allow incognito, as at times at work, the panel says so.

When the user allows it, an incognito window has its own list, split and lock, as any other
window. The list itself always belongs to the normal profile, so it does not ask the sites for the
icons of incognito tabs: it shows the first letter of the title.

## Tools of the active tab

The second line of buttons acts on the active tab, the one in bold. The rows have only
the buttons that each tab needs, so there is room for the titles.

| Button | What happens |
|---|---|
| Lock | The tab keeps its pane, see below. Pressed again, it unlocks, from either of the two tabs. Disabled when the tab is not in a split |
| Enlarge | The same as the double click on the row: the tab fills the window, and the other one stays open next to it. The side button of the other tab makes the split again. Disabled when the tab is not in a split |
| Reload | Loads the page again |
| Speaker | Silences the tab, also before it plays, or lets it play again |

## Rows

| Situation | Click | Double click |
|---|---|---|
| Normal tab | Opens it | The same |
| Tab of a split out of view | Brings the split back | Dissolves the split, opens the tab in the full window |
| Tab of the split in view | Moves only the focus | The same as above |

The first click acts at once, without waiting for a second one. A double click
on a side button acts once.

**The speaker** takes the place of the icon on the tabs that play a sound. A click silences
them, whatever tab is in view. It stays on a muted tab also in silence, to undo the choice.

**Pinned tabs** have a dot before the title. **Groups** are respected by every action
but not shown: their name and colour need one more permission.

## Links

The entry **Open link in the other pane** is in the right-click menu of the links
to web pages. The page with the link never moves.

| Situation | What happens |
|---|---|
| No split | The page goes on the left, the link opens on the right |
| Split, link in the left tab | The link takes the place of the right tab |
| Split, link in the right tab | The link takes the place of the left tab |

The old tab stays open right after the split, or is closed if the user chose so
in the settings. Group and pinned state follow the rule of the side buttons,
which always keep the old tab. Pinned tabs are never closed.

Closing is the last step. If something fails before, the tabs are put back and
the link stays open in a tab outside the split.

## Locked tab

One tab of a split can keep its pane. While that split is in view, what is opened goes
in the other pane, the free one. A small padlock marks the tab in the
list, unless the list is narrower than 140 pixels.

| What is opened | Where it goes |
|---|---|
| A tab clicked in the list | The free pane. A tab of another split shows that split |
| A new tab, from the list or with Ctrl+T | The free pane |
| A link from another app | The free pane |
| A link that asks for a new tab, from either page | The free pane |
| "Open link in the other pane", from either page | The free pane. The page with the link stays open, also when it was there |
| A tab in the background: middle click, Ctrl+click | It stays in the background |

- The tab that goes out of the free pane stays open. It takes the place in the list of the tab that came in, or goes right after the split.
- The buttons for the locked side are disabled on the tabs outside the split. The two tabs of the split can still swap, and the lock follows its tab.
- While another tab fills the window, everything opens as usual. The browser says from which tab a new one was opened. When it does not, the tab seen last counts.
- A double click still shows a tab in the full window. This dissolves the split.
- The lock ends when it is removed, when the split is dissolved, also by closing its other tab, and when the browser restarts.
- A plain click on a link inside the locked page changes that page, as always. To know of it the extension would need access to the sites.

## Tabs opened by a page

Some links ask for a new tab, and so do some scripts. The browser shows that tab
in the full window, over the split. The extension puts it in the pane of the page
that opened it: `l*[ r] c` becomes `x*[ r] l c`.

- The page that opened it always stays open, right after the split, whatever the setting for the links says: the user has not left it on purpose.
- Outside a split nothing changes. With a locked tab its rules win.
- Tabs that the user opens on purpose are left alone: Ctrl+T, middle click, Ctrl+click, a duplicated tab. So are the small windows opened by a page.

## Dragging

- A tab of a split moves with its pair.
- Nothing lands between the two tabs of a pair.
- Pinned tabs stay before the others.
- During a search dragging is off, because the visible places are not the real ones.

## Theme

Auto follows the browser. Light, Dark and Black win over it. The choice is the
same in every window and stays after a restart. It is kept in `localStorage`, so
it needs no permission.

## When something goes wrong

- One action at a time: the others wait in a queue.
- Each action reads the tabs again before it starts.
- While the user drags a native tab the browser refuses changes: the extension tries again for about three seconds.
- If a step fails, order, groups, pinned state, splits and active tab are put back, and the panel says so.
- Without `createSplit` and `unsplit` the side buttons are disabled and the panel says why.

## What the browser was seen to do

Tried in Chromium 159 on Linux. The owner uses the extension in Brave on macOS,
where it works; the cases below were not checked there one by one.

| Question | Answer |
|---|---|
| Does the side follow the strip or the ids? | The strip |
| Does moving both tabs of a pair keep the split? | No, it dissolves it |
| Does a tab moved between the two dissolve the split? | Yes |
| Does moving another tab past a pair keep the split? | Yes |
| What does pinning one tab of a split do? | Dissolves the split |
| What does grouping one tab of a split do? | Groups both |
| How can a tab opened by a page be told from the others? | It has an opener, it is active, and it has no address yet, not even a pending one |
| How narrow can a window of the extension be? | It was opened at 60 pixels on Linux. Other systems may have a limit |
| How narrow can the side panel be? | 360 pixels, also for an empty extension. The browser sets the limit and no extension can change it. The page itself works down to 120 |
| What does "Open link in right view", of the browser itself, do? | The link takes the place of the page, which is no longer open in a tab. Our entry keeps it |

The automatic tests send the event of the link menu, because they cannot click a
menu of the system. The real menu was clicked by hand in Chromium 159 on Linux.

Still to be tried by hand, in Brave and in Chrome:

- [ ] `createSplit` and `unsplit` exist in Brave: the side buttons are enabled.
- [ ] The icon opens and closes the window of the list, on macOS and Windows too, from full screen and with more screens.
- [x] With AeroSpace, a tiling window manager for macOS, the windows stay where it puts them. Tried in Brave.
- [ ] On macOS, one click is enough to use the list when the browser has the focus, and the other way round.
- [ ] The shortcut on macOS. Real keys were tried in Chromium 159 and Brave 1.101 on Linux.
- [ ] The entry in the menu of a link, with the panel open and closed.
- [ ] The panel works in Brave with compact vertical tabs.
- [ ] What left and right mean in Brave with a split one above the other.
- [ ] Brave refuses the extension below Chromium 155.
- [ ] With two windows, each panel shows its own tabs.

## Left out of the first version

Pinning from the list, the name and colour of the groups, multiple selection, right-click menu, moving a tab
to a new window, entries in the menu of the native strip.
