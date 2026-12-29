# Behaviour

What the extension does and why. The tests in `tests/actions.test.ts` follow
the same cases.

Notation, also used by the tests: `l*[ r] c x` is a strip with `l` and `r` in a
split and `l` active. `^` is a pinned tab, `#1` a group. X is the tab clicked.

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

## Rows

| Situation | Click | Double click |
|---|---|---|
| Normal tab | Opens it | The same |
| Tab of a split out of view | Brings the split back | Dissolves the split, opens the tab in the full window |
| Tab of the split in view | Moves only the focus | The same as above |

The first click acts at once, without waiting for a second one. A double click
on a side button acts once.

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

Tried in Chromium 159 on Linux. **Not tried in Brave yet.**

| Question | Answer |
|---|---|
| Does the side follow the strip or the ids? | The strip |
| Does moving both tabs of a pair keep the split? | No, it dissolves it |
| Does a tab moved between the two dissolve the split? | Yes |
| Does moving another tab past a pair keep the split? | Yes |
| What does pinning one tab of a split do? | Dissolves the split |
| What does grouping one tab of a split do? | Groups both |

Still to be tried by hand, in Brave and in Chrome:

- [ ] `createSplit` and `unsplit` exist in Brave: the side buttons are enabled.
- [ ] The icon opens the panel.
- [ ] The panel works in Brave with compact vertical tabs.
- [ ] What left and right mean in Brave with a split one above the other.
- [ ] Brave refuses the extension below Chromium 155.
- [ ] With two windows, each panel shows its own tabs.

## Left out of the first version

Pin and mute, new tab button, multiple selection, right-click menu, moving a tab
to a new window, keyboard shortcuts, entries in the menu of the native strip.
