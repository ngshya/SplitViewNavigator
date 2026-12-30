import AppKit
import HoverCore

/// Follows the mouse and focuses the window of a browser where it rests.
/// Between two movements it does nothing, so it costs no battery.
final class MouseWatcher {
    private let settings: Settings
    private var tracker: HoverTracker
    private var monitor: Any?
    private var isWaiting = false

    init(settings: Settings) {
        self.settings = settings
        tracker = HoverTracker(delay: Double(settings.delay) / 1000)
    }

    /// Starts, stops or changes the wait, as the settings say.
    func update() {
        tracker.delay = Double(settings.delay) / 1000
        if settings.isOn, monitor == nil {
            monitor = NSEvent.addGlobalMonitorForEvents(
                matching: [.mouseMoved, .leftMouseDown, .rightMouseDown, .otherMouseDown, .scrollWheel]
            ) { [weak self] event in self?.received(event) }
        } else if !settings.isOn, let monitor {
            NSEvent.removeMonitor(monitor)
            self.monitor = nil
            tracker.cancel()
        }
    }

    private func received(_ event: NSEvent) {
        guard event.type == .mouseMoved else { return tracker.cancel() }
        tracker.mouseMoved(at: now(), sinceLastKey: Screen.sinceLastKey())
        if !isWaiting { advance() }
    }

    /// One wait at a time, however many movements arrive.
    private func advance() {
        isWaiting = false
        switch tracker.step(at: now(), sinceLastKey: Screen.sinceLastKey()) {
        case .idle:
            break
        case .wait(let seconds):
            isWaiting = true
            DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { [weak self] in self?.advance() }
        case .check:
            check()
        }
    }

    private func check() {
        // Control keeps everything as it is, for as long as it is held.
        guard NSEvent.pressedMouseButtons == 0, !NSEvent.modifierFlags.contains(.control) else { return }
        guard let mouse = Screen.mouse() else { return }
        let target = findTarget(
            at: mouse,
            windows: Screen.windows(),
            frontmost: NSWorkspace.shared.frontmostApplication?.processIdentifier,
            browsers: Screen.browsers(settings.browsers),
            screens: Screen.frames()
        )
        switch target {
        case .window(let window):
            WindowFocus.focus(window)
        case .none(let reason):
            Log.write("nothing to do: \(reason)")
        }
    }

    private func now() -> TimeInterval {
        ProcessInfo.processInfo.systemUptime
    }
}
