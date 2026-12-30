import AppKit
import HoverCore

/// Reads what is on the screen now.
enum Screen {
    /// The mouse, with the origin at the top left of the main screen.
    static func mouse() -> CGPoint? {
        CGEvent(source: nil)?.location
    }

    /// Seconds since a key was pressed. The system only tells the time, never the key.
    static func sinceLastKey() -> TimeInterval {
        CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: .keyDown)
    }

    static func frames() -> [CGRect] {
        var count: UInt32 = 0
        guard CGGetActiveDisplayList(0, nil, &count) == .success, count > 0 else { return [] }
        var displays = [CGDirectDisplayID](repeating: 0, count: Int(count))
        guard CGGetActiveDisplayList(count, &displays, &count) == .success else { return [] }
        return displays.prefix(Int(count)).map { CGDisplayBounds($0) }
    }

    /// The windows on the screen, the front one first.
    static func windows() -> [ScreenWindow] {
        let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
        let list = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] ?? []
        return list.compactMap(window)
    }

    /// The running browsers among the chosen ones.
    static func browsers(_ bundleIds: Set<String>) -> Set<Int32> {
        Set(bundleIds.flatMap { id in
            NSRunningApplication.runningApplications(withBundleIdentifier: id).map(\.processIdentifier)
        })
    }

    private static func window(_ info: [String: Any]) -> ScreenWindow? {
        guard
            let pid = info[kCGWindowOwnerPID as String] as? NSNumber,
            let layer = info[kCGWindowLayer as String] as? NSNumber,
            let bounds = info[kCGWindowBounds as String] as? NSDictionary,
            let frame = CGRect(dictionaryRepresentation: bounds as CFDictionary)
        else { return nil }
        return ScreenWindow(
            pid: pid.int32Value,
            owner: info[kCGWindowOwnerName as String] as? String ?? "",
            layer: layer.intValue,
            alpha: (info[kCGWindowAlpha as String] as? NSNumber)?.doubleValue ?? 1,
            frame: frame
        )
    }
}
