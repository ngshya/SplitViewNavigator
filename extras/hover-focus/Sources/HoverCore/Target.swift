#if canImport(CoreGraphics)
import CoreGraphics
#endif
import Foundation

/// A window as the system lists it, with the origin at the top left of the main screen.
public struct ScreenWindow: Equatable {
    public let pid: Int32
    public let owner: String
    /// 0 for normal windows, more for menus, panels and overlays.
    public let layer: Int
    public let alpha: Double
    public let frame: CGRect

    public init(pid: Int32, owner: String, layer: Int, alpha: Double, frame: CGRect) {
        self.pid = pid
        self.owner = owner
        self.layer = layer
        self.alpha = alpha
        self.frame = frame
    }
}

/// The window to focus, or the reason to leave everything as it is.
public enum Target: Equatable {
    case window(ScreenWindow)
    case none(Reason)

    public enum Reason: Equatable {
        case otherAppInUse
        case menuOpen
        case covered(by: String)
        case notABrowser
    }
}

/// The level of the menus. A browser with a menu open must not lose it.
private let menuLayer = 101

/// Finds the window of a browser below the mouse.
///
/// Both the app in use and the window below the mouse must be of the browsers
/// chosen by the user. This keeps every other app as it always was.
///
/// - Parameter windows: the windows on the screen, the front one first.
public func findTarget(
    at point: CGPoint,
    windows: [ScreenWindow],
    frontmost: Int32?,
    browsers: Set<Int32>,
    screens: [CGRect]
) -> Target {
    guard let frontmost, browsers.contains(frontmost) else { return .none(.otherAppInUse) }
    if windows.contains(where: { browsers.contains($0.pid) && $0.layer >= menuLayer && $0.alpha > 0 }) {
        return .none(.menuOpen)
    }
    for window in windows where window.alpha > 0 && window.frame.contains(point) {
        if window.layer < 0 || isSystemBackdrop(window, screens: screens) { continue }
        if window.layer > 0 { return .none(.covered(by: window.owner)) }
        return browsers.contains(window.pid) ? .window(window) : .none(.notABrowser)
    }
    return .none(.notABrowser)
}

/// The system lists the mouse pointer, and a clear window of the Dock as large
/// as the screen. They cover nothing.
private func isSystemBackdrop(_ window: ScreenWindow, screens: [CGRect]) -> Bool {
    switch window.owner {
    case "Window Server", "WindowServer":
        return true
    case "Dock":
        return screens.contains { sameFrame($0, window.frame) }
    default:
        return false
    }
}

/// Whether two frames are the same, but for the rounding of the system.
public func sameFrame(_ a: CGRect, _ b: CGRect, tolerance: CGFloat = 2) -> Bool {
    abs(a.minX - b.minX) <= tolerance && abs(a.minY - b.minY) <= tolerance
        && abs(a.width - b.width) <= tolerance && abs(a.height - b.height) <= tolerance
}
