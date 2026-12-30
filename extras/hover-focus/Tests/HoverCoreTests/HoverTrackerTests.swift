import XCTest
@testable import HoverCore

final class HoverTrackerTests: XCTestCase {
    private let longAgo: TimeInterval = 60

    func testStaysIdleUntilTheMouseMoves() {
        var tracker = HoverTracker(delay: 0.1)
        XCTAssertEqual(tracker.step(at: 100, sinceLastKey: longAgo), .idle)
    }

    func testChecksOnceAfterTheMouseRests() {
        var tracker = HoverTracker(delay: 0.5)
        tracker.mouseMoved(at: 10, sinceLastKey: longAgo)
        XCTAssertEqual(tracker.step(at: 10.25, sinceLastKey: longAgo), .wait(0.25))
        XCTAssertEqual(tracker.step(at: 10.5, sinceLastKey: longAgo), .check)
        XCTAssertEqual(tracker.step(at: 11, sinceLastKey: longAgo), .idle)
    }

    func testAMouseThatOnlyPassesKeepsWaiting() {
        var tracker = HoverTracker(delay: 0.5)
        tracker.mouseMoved(at: 10, sinceLastKey: longAgo)
        tracker.mouseMoved(at: 10.25, sinceLastKey: longAgo)
        XCTAssertEqual(tracker.step(at: 10.5, sinceLastKey: longAgo), .wait(0.25))
    }

    func testABumpWhileTypingDoesNothingAlsoLater() {
        var tracker = HoverTracker(delay: 0.1)
        tracker.mouseMoved(at: 10, sinceLastKey: 0.3)
        XCTAssertEqual(tracker.step(at: 20, sinceLastKey: longAgo), .idle)
    }

    func testAKeyPressedDuringTheWaitCancelsIt() {
        var tracker = HoverTracker(delay: 0.5)
        tracker.mouseMoved(at: 10, sinceLastKey: longAgo)
        XCTAssertEqual(tracker.step(at: 10.5, sinceLastKey: 0.2), .idle)
        XCTAssertEqual(tracker.step(at: 20, sinceLastKey: longAgo), .idle)
    }

    func testCancelForgetsTheMovement() {
        var tracker = HoverTracker(delay: 0.1)
        tracker.mouseMoved(at: 10, sinceLastKey: longAgo)
        tracker.cancel()
        XCTAssertEqual(tracker.step(at: 20, sinceLastKey: longAgo), .idle)
    }
}
