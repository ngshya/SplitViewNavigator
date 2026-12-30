import AppKit
import HoverCore

/// Focuses a window through the Accessibility functions of the system.
enum WindowFocus {
    /// Whether the user has allowed the app in the Accessibility settings.
    static func isAllowed(ask: Bool = false) -> Bool {
        AXIsProcessTrustedWithOptions(["AXTrustedCheckOptionPrompt": ask] as CFDictionary)
    }

    /// Gives the focus to a window, unless it has it already.
    static func focus(_ target: ScreenWindow) {
        let app = AXUIElementCreateApplication(target.pid)
        // A browser that does not answer must not stop this app for long.
        AXUIElementSetMessagingTimeout(app, 0.25)

        let isActive = NSWorkspace.shared.frontmostApplication?.processIdentifier == target.pid
        if isActive, hasFocus(target, in: app) { return }

        // Accessibility and the list of the windows share no public number, so
        // the frame tells which window is which.
        let windows = attribute(kAXWindowsAttribute, of: app) as? [AXUIElement] ?? []
        guard let window = windows.first(where: { isSame($0, target) }) else {
            Log.write("no window of the browser has the frame \(target.frame)")
            return
        }

        AXUIElementSetAttributeValue(window, kAXMainAttribute as CFString, kCFBooleanTrue)
        let raised = AXUIElementPerformAction(window, kAXRaiseAction as CFString)
        if !isActive {
            NSRunningApplication(processIdentifier: target.pid)?.activate(options: [])
        }
        Log.write("focus \(target.owner) \(target.frame), raise: \(raised.rawValue)")

        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
            Log.write(hasFocus(target, in: app) ? "it has the focus" : "it did NOT take the focus")
        }
    }

    private static func hasFocus(_ target: ScreenWindow, in app: AXUIElement) -> Bool {
        guard let focused = attribute(kAXFocusedWindowAttribute, of: app),
              CFGetTypeID(focused) == AXUIElementGetTypeID()
        else { return false }
        return isSame(focused as! AXUIElement, target)
    }

    private static func isSame(_ window: AXUIElement, _ target: ScreenWindow) -> Bool {
        var origin = CGPoint.zero
        var size = CGSize.zero
        guard read(kAXPositionAttribute, of: window, as: .cgPoint, into: &origin),
              read(kAXSizeAttribute, of: window, as: .cgSize, into: &size)
        else { return false }
        return sameFrame(CGRect(origin: origin, size: size), target.frame)
    }

    private static func read<Value>(
        _ name: String, of element: AXUIElement, as type: AXValueType, into value: inout Value
    ) -> Bool {
        guard let found = attribute(name, of: element), CFGetTypeID(found) == AXValueGetTypeID() else { return false }
        return withUnsafeMutablePointer(to: &value) { AXValueGetValue(found as! AXValue, type, $0) }
    }

    private static func attribute(_ name: String, of element: AXUIElement) -> CFTypeRef? {
        var value: CFTypeRef?
        return AXUIElementCopyAttributeValue(element, name as CFString, &value) == .success ? value : nil
    }
}
