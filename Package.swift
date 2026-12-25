// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "AnyCursor",
    platforms: [
        .macOS(.v13)
    ],
    products: [
        .executable(name: "AnyCursor", targets: ["AnyCursor"])
    ],
    targets: [
        .executableTarget(
            name: "AnyCursor",
            path: "Sources/AnyCursor",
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
