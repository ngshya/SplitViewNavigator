import AppKit

let settings = Settings()
let watcher = MouseWatcher(settings: settings)

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let menuBar = MenuBar(settings: settings) { watcher.update() }
// The app does not keep its delegate, so it stays in a name.
let events = AppEvents { menuBar.showIcon() }
app.delegate = events

if !WindowFocus.isAllowed(ask: true) {
    Log.write("waiting for the Accessibility permission")
}
watcher.update()
app.run()
