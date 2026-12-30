import AppKit

/// Hears what the system tells the app.
final class AppEvents: NSObject, NSApplicationDelegate {
    private let onReopen: () -> Void

    init(onReopen: @escaping () -> Void) {
        self.onReopen = onReopen
    }

    /// The user opened the app while it was already running.
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        onReopen()
        return false
    }
}
