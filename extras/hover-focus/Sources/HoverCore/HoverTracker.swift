import Foundation

/// Decides when the mouse has rested long enough. It never reads the clock or
/// the keyboard: the caller says what time it is and how long ago a key was
/// pressed.
public struct HoverTracker {
    public enum Step: Equatable {
        /// Nothing to do until the mouse moves again.
        case idle
        /// Ask again after this many seconds.
        case wait(TimeInterval)
        /// The mouse is at rest: look at the window below it.
        case check
    }

    /// How long the mouse must stay still, in seconds.
    public var delay: TimeInterval
    /// How long after a key the mouse is ignored, so that a small bump does not
    /// move the keyboard to another window in the middle of a word.
    public let typingPause: TimeInterval

    private var restsAt: TimeInterval?

    public init(delay: TimeInterval, typingPause: TimeInterval = 1) {
        self.delay = delay
        self.typingPause = typingPause
    }

    /// The mouse moved. Only a movement starts the wait, so a window that
    /// appears below a still mouse, or one chosen with the keyboard, is left alone.
    public mutating func mouseMoved(at now: TimeInterval, sinceLastKey: TimeInterval) {
        restsAt = sinceLastKey < typingPause ? nil : now + delay
    }

    /// Forgets the movement, for example because a button was pressed.
    public mutating func cancel() {
        restsAt = nil
    }

    /// What to do now. It answers `check` once for each rest of the mouse.
    public mutating func step(at now: TimeInterval, sinceLastKey: TimeInterval) -> Step {
        guard let restsAt else { return .idle }
        if sinceLastKey < typingPause {
            self.restsAt = nil
            return .idle
        }
        if now < restsAt { return .wait(restsAt - now) }
        self.restsAt = nil
        return .check
    }
}
