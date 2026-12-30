/// A browser that the user can choose.
public struct Browser: Equatable {
    public let name: String
    public let bundleId: String
    public let onByDefault: Bool

    public static let all: [Browser] = [
        Browser(name: "Brave", bundleId: "com.brave.Browser", onByDefault: true),
        Browser(name: "Chrome", bundleId: "com.google.Chrome", onByDefault: true),
        Browser(name: "Chromium", bundleId: "org.chromium.Chromium", onByDefault: false),
        Browser(name: "Edge", bundleId: "com.microsoft.edgemac", onByDefault: false),
    ]
}

/// The waits that the menu offers, in milliseconds. Never zero: the windows would be
/// read at every movement, and zero is also what an empty preference gives.
public let delayChoices: [Int] = [10, 20, 30, 50, 100, 200, 300, 500]
public let defaultDelay: Int = 100
