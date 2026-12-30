# HoverFocus

A small app for the menu bar of macOS. When the mouse rests on a window of Brave
or Chrome, that window gets the focus, so the next click works at once.

**State: a first version.** It works in Brave on macOS. Its rules are tested on every
change.

## Why it is here

The list of SplitViewNavigator is a window of its own. On macOS a window that is
not in use does not see the mouse: the rows do not light up, and the first click
only wakes the window. So changing a tab from the page takes two clicks, not one.

An extension cannot repair this. The browser does not tell it where the mouse is
outside its own page, and macOS has no setting for it. It takes a program outside
the browser, with the permission to focus the windows of other apps.

That program does not belong in the extension, so it has a folder of its own:

- **The extension does not need it**, and does not know if it is there.
- **It never goes into the package of the store.** The extension keeps its few permissions.
- **It is for macOS only.** Windows and many Linux desktops have this as a setting (see below).

[AutoRaise](https://github.com/sbmpost/AutoRaise) does the same for every app, with
many more options. HoverFocus was written from zero to do less: only the browsers,
and never in the middle of a word.

## What it does

It acts only when **both** the app in use and the window below the mouse are of the
chosen browsers. From any other app, or over any other app, nothing changes.

It also leaves everything as it is:

- while the mouse moves, or only passes over a window;
- for one second after a key is pressed, so a bump of the mouse does not steal the keyboard;
- while a button of the mouse or **Control** is held;
- while a menu of the browser is open, or something else covers the window;
- when the focus moves with the keyboard and the mouse stays still.

The menu has the wait (from 10 to 500 ms, 100 at the start), the browsers (Brave and Chrome at the
start, also Chromium and Edge) and the opening at login.

**Hide This Icon** takes the icon away from the menu bar, and the app keeps working. To
see it again, open HoverFocus from Applications. The icon also comes back by itself when
the app starts without the Accessibility permission.

## Install

It needs macOS 13 or later.

1. Download [HoverFocus.zip](https://github.com/ngshya/SplitViewNavigator/releases/latest/download/HoverFocus.zip) from the last release and open it.
2. Move `HoverFocus.app` to **Applications** and open it.
3. macOS stops it, because the app is not registered with Apple. Go to **System Settings > Privacy & Security**, choose **Open Anyway**, and confirm.
4. Allow it in **System Settings > Privacy & Security > Accessibility**.
5. Click on a page, then rest the mouse on the list: the row should light up without a click.

After an update, macOS may forget the permission. Remove HoverFocus from that
list with the minus button, and allow it again.

If it does nothing, start it from the terminal: it says what it decides, and why.

```bash
/Applications/HoverFocus.app/Contents/MacOS/HoverFocus --verbose
```

## Build it

It needs the tools of Apple (`xcode-select --install`). An app built on your own Mac
skips step 3.

```bash
./scripts/build-app.sh
```

## Privacy

It uses no network and writes only its own settings. It does not read the keys: it
asks the system only how long ago the last one was pressed. It does not read the
titles of the windows.

## Known limits

- Two windows with the same place and size cannot be told apart, so with windows
  piled up the focus may go to the wrong one.
- If the app in use is not a browser, the first click on the list still only wakes it.

## Windows and Linux

There the system can do this without a program, but for every app:

- **Windows**: Control Panel > Ease of Access Center > Make the mouse easier to use >
  *Activate a window by hovering over it with the mouse*.
- **Linux Mint (Cinnamon)**: System Settings > Windows > Behavior, the focus mode.
- **GNOME**: GNOME Tweaks > Windows > *Focus on Hover*.

## Map

| Folder | Content |
|---|---|
| `Sources/HoverCore` | The rules: when to act, and on which window. They never touch the system |
| `Sources/HoverFocus` | The mouse, the windows, the menu and the settings |
| `Tests` | The tests of the rules, with `swift test` (it needs Xcode) |
