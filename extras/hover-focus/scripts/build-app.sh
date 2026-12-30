#!/bin/bash
# Builds HoverFocus.app in the folder of the project. What is written after the name
# of the script goes to the compiler: the releases ask for both kinds of Mac.
set -euo pipefail
cd "$(dirname "$0")/.."

swift build -c release "$@"
APP=HoverFocus.app
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS"
cp "$(swift build -c release "$@" --show-bin-path)/HoverFocus" "$APP/Contents/MacOS/"
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key><string>HoverFocus</string>
    <key>CFBundleIdentifier</key><string>io.github.ngshya.HoverFocus</string>
    <key>CFBundleName</key><string>HoverFocus</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleShortVersionString</key><string>0.1.0</string>
    <key>CFBundleVersion</key><string>1</string>
    <key>LSMinimumSystemVersion</key><string>13.0</string>
    <key>LSUIElement</key><true/>
</dict>
</plist>
PLIST
codesign --force --sign - "$APP"
echo "Built $PWD/$APP"
