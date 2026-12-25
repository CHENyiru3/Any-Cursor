// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "CatCursor",
    platforms: [
        .macOS(.v13)
    ],
    products: [
        .executable(name: "CatCursor", targets: ["CatCursor"])
    ],
    targets: [
        .executableTarget(
            name: "CatCursor",
            path: "Sources/CatCursor",
            linkerSettings: [
                .linkedFramework("AppKit"),
                .linkedFramework("CoreGraphics"),
                .linkedFramework("JavaScriptCore"),
                .linkedFramework("SwiftUI"),
                .linkedFramework("ServiceManagement")
            ]
        )
    ]
)
