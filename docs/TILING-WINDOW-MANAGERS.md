# Tiling window managers

The extension may interfere with a tiling window manager. Both want to place the
windows: the extension puts the list beside the browser, and the manager gives
every window a place of its own.

To avoid a fight, the extension leaves the windows alone as soon as it notices that
another program places them. So, with a manager:

- the windows may move once or twice when the list opens, then they stop;
- the starting width and the side in the settings may not hold, because the manager decides them;
- when the list closes, it is the manager that gives its place back to the browser.

If the windows go on moving, please open an issue with the name of the manager and
the spaces it leaves around the windows. Only AeroSpace was tried. With another one,
look for a way to give a fixed width to the window with the title
`SplitViewNavigator`, or to leave it out of the tiling.

## An example: AeroSpace

[AeroSpace](https://github.com/nikitabobko/AeroSpace) is a tiling window manager
for macOS. It opens the list as wide as the browser. To open it always with the same
width, let AeroSpace resize it. This was tried in Brave on macOS, and needs version
0.4.0 or later of the extension.

### 1. The script

Save it as `~/bin/splitview-list.sh`, or in another folder that is not emptied at
restart, as `/tmp` is. `WIDTH` is the width in pixels.

```bash
#!/bin/bash
# Gives the window of SplitViewNavigator a fixed width in AeroSpace.
WIDTH=240
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

find_list() {
  aerospace list-windows --all --format '%{window-id}|%{window-title}' |
    awk -F'|' '$2 == "SplitViewNavigator" { print $1; exit }'
}

# Look for the window for about five seconds: its title may come late.
for _ in {1..50}; do
  id=$(find_list)
  [ -n "$id" ] && break
  sleep 0.1
done
[ -n "$id" ] || exit 0

# At once, and again for a moment, while the windows may still be moving.
for _ in {1..6}; do
  aerospace resize --window-id "$id" width "$WIDTH"
  sleep 0.2
done
```

To try it, open the list and run `bash ~/bin/splitview-list.sh`.

### 2. The rule

Add it to the configuration of AeroSpace, normally `~/.aerospace.toml`:

```toml
[[on-window-detected]]
if.app-id = "com.brave.Browser"
run = "exec-and-forget /bin/bash $HOME/bin/splitview-list.sh"
```

For Chrome the id is `com.google.Chrome`.

**If there is already a rule for the browser**, do not add a second one. AeroSpace
stops at the first rule that matches, unless it has `check-further-callbacks = true`,
and the list is a window of the browser too. Put both commands in the same rule:

```toml
[[on-window-detected]]
if.app-id = "com.brave.Browser"
run = [
    "move-node-to-workspace B",
    "exec-and-forget /bin/bash $HOME/bin/splitview-list.sh",
]
```

Then run `aerospace reload-config`, and close and open the list.

### 3. The settings of the extension

AeroSpace normally puts a new window on the right. Choose the same side and the same
width in the settings of the extension, so that the windows move less when the
list opens.

### Good to know

- The rule starts for every new window of the browser. If the list is already open, it goes back to the width of the script.
- The rule does not filter by title, because the title may come after the window. The script waits for it, up to about five seconds.
- With a rule that sends the browser to a workspace, the list goes there too, also when the browser was moved to another one.

### If it does not work

| What happens | What to check |
|---|---|
| The script works by hand, but not when the list opens | Another rule for the browser comes first |
| The script does nothing | `aerospace list-windows --all` must show a window with the title `SplitViewNavigator` |
| The windows go on resizing | The version of the extension, in `brave://extensions` |
