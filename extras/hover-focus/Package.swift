// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "HoverFocus",
    platforms: [.macOS(.v13)],
    targets: [
        .target(name: "HoverCore"),
        .executableTarget(name: "HoverFocus", dependencies: ["HoverCore"]),
        .testTarget(name: "HoverCoreTests", dependencies: ["HoverCore"]),
    ]
)
