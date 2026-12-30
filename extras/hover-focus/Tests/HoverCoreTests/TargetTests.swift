#if canImport(CoreGraphics)
import CoreGraphics
#endif
import XCTest
@testable import HoverCore

final class TargetTests: XCTestCase {
    private let brave: Int32 = 1
    private let chrome: Int32 = 2
    private let terminal: Int32 = 3
    private let screen = CGRect(x: 0, y: 0, width: 1500, height: 900)
    private let list = CGRect(x: 0, y: 30, width: 300, height: 870)
    private let page = CGRect(x: 300, y: 30, width: 1200, height: 870)
    private let onList = CGPoint(x: 100, y: 400)

    private func window(_ pid: Int32, _ frame: CGRect, layer: Int = 0, owner: String = "App", alpha: Double = 1) -> ScreenWindow {
        ScreenWindow(pid: pid, owner: owner, layer: layer, alpha: alpha, frame: frame)
    }

    private func find(_ windows: [ScreenWindow], frontmost: Int32? = 1, at point: CGPoint? = nil) -> Target {
        findTarget(at: point ?? onList, windows: windows, frontmost: frontmost, browsers: [brave, chrome], screens: [screen])
    }

    func testFindsTheOtherWindowOfTheSameBrowser() {
        XCTAssertEqual(find([window(brave, page), window(brave, list)]), .window(window(brave, list)))
    }

    func testGoesFromOneBrowserToAnother() {
        XCTAssertEqual(find([window(brave, page), window(chrome, list)]), .window(window(chrome, list)))
    }

    func testTheFrontWindowWins() {
        XCTAssertEqual(find([window(chrome, screen), window(brave, list)]), .window(window(chrome, screen)))
    }

    func testAnotherAppInUseIsNeverInterrupted() {
        XCTAssertEqual(find([window(terminal, page), window(brave, list)], frontmost: terminal), .none(.otherAppInUse))
        XCTAssertEqual(find([window(brave, list)], frontmost: nil), .none(.otherAppInUse))
    }

    func testAnotherAppBelowTheMouseIsLeftAlone() {
        XCTAssertEqual(find([window(brave, page), window(terminal, list)]), .none(.notABrowser))
        XCTAssertEqual(find([window(terminal, list), window(brave, screen)]), .none(.notABrowser))
        XCTAssertEqual(find([window(brave, page)]), .none(.notABrowser))
    }

    func testAnOpenMenuIsKept() {
        let menu = window(brave, CGRect(x: 700, y: 300, width: 200, height: 300), layer: 101)
        XCTAssertEqual(find([menu, window(brave, page), window(brave, list)]), .none(.menuOpen))
    }

    func testAPanelOfAnotherAppCoversTheWindow() {
        let panel = window(terminal, CGRect(x: 50, y: 350, width: 200, height: 100), layer: 25, owner: "Spotlight")
        XCTAssertEqual(find([panel, window(brave, list)]), .none(.covered(by: "Spotlight")))
        XCTAssertEqual(find([panel, window(brave, list)], at: CGPoint(x: 10, y: 800)), .window(window(brave, list)))
    }

    func testTheClearWindowsOfTheSystemCoverNothing() {
        let pointer = window(9, CGRect(x: 90, y: 390, width: 20, height: 20), layer: 2_147_483_630, owner: "Window Server")
        let backdrop = window(8, screen, layer: 20, owner: "Dock")
        let hidden = window(7, screen, layer: 25, owner: "Helper", alpha: 0)
        XCTAssertEqual(find([pointer, backdrop, hidden, window(brave, list)]), .window(window(brave, list)))
    }

    func testTheDockCoversWhatIsBelowIt() {
        let dock = window(8, CGRect(x: 0, y: 200, width: 120, height: 500), layer: 20, owner: "Dock")
        XCTAssertEqual(find([dock, window(brave, list)]), .none(.covered(by: "Dock")))
    }

    func testFramesMayDifferByTheRounding() {
        XCTAssertTrue(sameFrame(list, list.offsetBy(dx: 1, dy: -1)))
        XCTAssertFalse(sameFrame(list, page))
    }
}
