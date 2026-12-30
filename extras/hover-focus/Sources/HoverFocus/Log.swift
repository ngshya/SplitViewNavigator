import Foundation

/// Says what the app decides, only when it is started with `--verbose`.
/// It never writes the titles of the windows.
enum Log {
    private static let isOn = CommandLine.arguments.contains("--verbose")

    static func write(_ text: @autoclosure () -> String) {
        guard isOn else { return }
        FileHandle.standardError.write(Data((text() + "\n").utf8))
    }
}
