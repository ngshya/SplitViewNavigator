import AppKit
import HoverCore
import ServiceManagement

/// The icon in the menu bar, with the settings.
final class MenuBar: NSObject, NSMenuDelegate {
    private let settings: Settings
    private let onChange: () -> Void
    private let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)

    init(settings: Settings, onChange: @escaping () -> Void) {
        self.settings = settings
        self.onChange = onChange
        super.init()
        item.button?.image = NSImage(systemSymbolName: "cursorarrow.rays", accessibilityDescription: "HoverFocus")
        let menu = NSMenu()
        menu.delegate = self
        item.menu = menu
        showState()
    }

    /// Puts the icon back, for example when the user opens the app again.
    func showIcon() {
        settings.showsIcon = true
        showState()
    }

    /// The menu is written again each time it opens, so it is never out of date.
    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        if !WindowFocus.isAllowed() {
            menu.addItem(entry("Allow Accessibility…", #selector(allow)))
            menu.addItem(.separator())
        }
        menu.addItem(entry("Focus on Hover", #selector(toggle), checked: settings.isOn))
        menu.addItem(submenu("Wait", delayChoices.map { delay in
            entry("\(delay) ms", #selector(chooseDelay(_:)), checked: delay == settings.delay, value: delay)
        }))
        menu.addItem(submenu("Browsers", Browser.all.map { browser in
            entry(browser.name, #selector(toggleBrowser(_:)),
                  checked: settings.browsers.contains(browser.bundleId), value: browser.bundleId)
        }))
        menu.addItem(entry("Open at Login", #selector(toggleLogin), checked: SMAppService.mainApp.status == .enabled))
        menu.addItem(entry("Hide This Icon…", #selector(hideIcon)))
        menu.addItem(.separator())
        menu.addItem(entry("Quit HoverFocus", #selector(quit)))
    }

    private func entry(_ title: String, _ action: Selector, checked: Bool = false, value: Any? = nil) -> NSMenuItem {
        let entry = NSMenuItem(title: title, action: action, keyEquivalent: "")
        entry.target = self
        entry.state = checked ? .on : .off
        entry.representedObject = value
        return entry
    }

    private func submenu(_ title: String, _ entries: [NSMenuItem]) -> NSMenuItem {
        let parent = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        let menu = NSMenu()
        entries.forEach(menu.addItem)
        parent.submenu = menu
        return parent
    }

    private func showState() {
        item.button?.appearsDisabled = !settings.isOn
        // Without the permission the app does nothing, and only the icon can say so.
        item.isVisible = settings.showsIcon || !WindowFocus.isAllowed()
    }

    private func changed() {
        showState()
        onChange()
    }

    @objc private func allow() {
        _ = WindowFocus.isAllowed(ask: true)
    }

    @objc private func toggle() {
        settings.isOn.toggle()
        changed()
    }

    @objc private func chooseDelay(_ sender: NSMenuItem) {
        guard let delay = sender.representedObject as? Int else { return }
        settings.delay = delay
        changed()
    }

    @objc private func toggleBrowser(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String else { return }
        settings.browsers.formSymmetricDifference([id])
        changed()
    }

    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled {
                try SMAppService.mainApp.unregister()
            } else {
                try SMAppService.mainApp.register()
            }
        } catch {
            NSAlert(error: error).runModal()
        }
    }

    @objc private func hideIcon() {
        let alert = NSAlert()
        alert.messageText = "Hide the icon?"
        alert.informativeText = "HoverFocus keeps working. To see the icon again, open HoverFocus from Applications."
        alert.addButton(withTitle: "Hide")
        alert.addButton(withTitle: "Cancel")
        NSApp.activate(ignoringOtherApps: true)
        guard alert.runModal() == .alertFirstButtonReturn else { return }
        settings.showsIcon = false
        showState()
    }

    @objc private func quit() {
        NSApp.terminate(nil)
    }
}
