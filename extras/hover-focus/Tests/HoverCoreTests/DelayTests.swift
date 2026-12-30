import XCTest
@testable import HoverCore

final class DelayTests: XCTestCase {
    func testTheMenuOffersShortWaitsInOrder() {
        XCTAssertEqual(delayChoices.first, 10)
        XCTAssertEqual(delayChoices, delayChoices.sorted())
        XCTAssertTrue(delayChoices.contains(defaultDelay))
    }

    /// The preferences read as zero when nothing was saved.
    func testZeroIsNotAChoice() {
        XCTAssertFalse(delayChoices.contains(0))
    }
}
