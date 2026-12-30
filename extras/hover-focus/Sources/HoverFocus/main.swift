import AppKit

let settings = Settings()
let watcher = MouseWatcher(settings: settings)

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let menuBar = MenuBar(settings: settings) { watcher.update() }

if !WindowFocus.isAllowed(ask: true) {
    Log.write("waiting for the Accessibility permission")
}
watcher.update()
app.run()
