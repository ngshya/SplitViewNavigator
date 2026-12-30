import Foundation
import HoverCore

/// What the user chose in the menu, kept in the preferences of the app.
final class Settings {
    private let store = UserDefaults.standard

    var isOn: Bool {
        get { store.object(forKey: "isOn") as? Bool ?? true }
        set { store.set(newValue, forKey: "isOn") }
    }

    /// Whether the icon is in the menu bar.
    var showsIcon: Bool {
        get { store.object(forKey: "showsIcon") as? Bool ?? true }
        set { store.set(newValue, forKey: "showsIcon") }
    }

    /// In milliseconds.
    var delay: Int {
        get {
            let saved = store.integer(forKey: "delay")
            return delayChoices.contains(saved) ? saved : defaultDelay
        }
        set { store.set(newValue, forKey: "delay") }
    }

    /// The bundle identifiers of the browsers to follow.
    var browsers: Set<String> {
        get {
            if let saved = store.stringArray(forKey: "browsers") { return Set(saved) }
            return Set(Browser.all.filter(\.onByDefault).map(\.bundleId))
        }
        set { store.set(newValue.sorted(), forKey: "browsers") }
    }
}
