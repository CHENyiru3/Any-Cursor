#!/usr/bin/env swift
// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import AppKit
import CoreGraphics

/// Procedurally renders the 1024x1024 macOS Big Sur / Sequoia squircle AppIcon PNG
/// and converts an `.iconset` directory into `AppIcon.icns` via `/usr/bin/iconutil`.

guard CommandLine.arguments.count >= 2 else {
    fputs("Usage: generate_icon.swift <output-AppIcon.icns>\n", stderr)
    exit(1)
}

let outputICNS = URL(fileURLWithPath: CommandLine.arguments[1])
let tempDir = FileManager.default.temporaryDirectory.appendingPathComponent("CatCursorIcon-\(UUID().uuidString)")
let iconsetDir = tempDir.appendingPathComponent("AppIcon.iconset", isDirectory: true)
try FileManager.default.createDirectory(at: iconsetDir, withIntermediateDirectories: true)

func renderIcon(pixelSize: Int) -> Data? {
    let cs = CGColorSpaceCreateDeviceRGB()
    guard let cg = CGContext(
        data: nil,
        width: pixelSize,
        height: pixelSize,
        bitsPerComponent: 8,
        bytesPerRow: pixelSize * 4,
        space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return nil }

    let s = CGFloat(pixelSize) / 1024.0
    // Flip to top-down 1024x1024 coordinate space
    cg.translateBy(x: 0, y: CGFloat(pixelSize))
    cg.scaleBy(x: s, y: -s)
    cg.setAllowsAntialiasing(true)
    cg.setShouldAntialias(true)

    // 1. macOS squircle card (#F6F6F3 warm paper background)
    let inset: CGFloat = 100
    let cardRect = CGRect(x: inset, y: inset, width: 1024 - inset * 2, height: 1024 - inset * 2)
    let cardPath = CGPath(roundedRect: cardRect, cornerWidth: 185, cornerHeight: 185, transform: nil)

    cg.saveGState()
    cg.setShadow(offset: CGSize(width: 0, height: -18 * s), blur: 36 * s, color: CGColor(gray: 0, alpha: 0.22))
    cg.setFillColor(red: 0.965, green: 0.965, blue: 0.953, alpha: 1.0) // #F6F6F3
    cg.addPath(cardPath)
    cg.fillPath()
    cg.restoreGState()

    // Subtle warm inner border
    cg.setStrokeColor(red: 0.83, green: 0.83, blue: 0.81, alpha: 1.0)
    cg.setLineWidth(6)
    cg.addPath(cardPath)
    cg.strokePath()

    // 2. Amber floor disc accent
    cg.saveGState()
    cg.setFillColor(red: 0.914, green: 0.710, blue: 0.227, alpha: 0.24)
    cg.fillEllipse(in: CGRect(x: 245, y: 650, width: 534, height: 170))
    cg.restoreGState()

    // 3. Cat silhouette mark scaled from 64x64 viewBox -> centered 620x620
    cg.saveGState()
    cg.translateBy(x: 196, y: 186)
    let markScale: CGFloat = 620.0 / 64.0
    cg.scaleBy(x: markScale, y: markScale)

    let catPath = CGMutablePath()
    catPath.move(to: CGPoint(x: 9, y: 6))
    catPath.addCurve(to: CGPoint(x: 6, y: 8), control1: CGPoint(x: 8, y: 5), control2: CGPoint(x: 6, y: 6))
    catPath.addLine(to: CGPoint(x: 9, y: 41))
    catPath.addCurve(to: CGPoint(x: 27, y: 53), control1: CGPoint(x: 10, y: 50), control2: CGPoint(x: 18, y: 54))
    catPath.addLine(to: CGPoint(x: 38, y: 52))
    catPath.addCurve(to: CGPoint(x: 51, y: 60), control1: CGPoint(x: 41, y: 56), control2: CGPoint(x: 45, y: 60))
    catPath.addCurve(to: CGPoint(x: 58, y: 52), control1: CGPoint(x: 56, y: 60), control2: CGPoint(x: 60, y: 56))
    catPath.addCurve(to: CGPoint(x: 53, y: 52), control1: CGPoint(x: 57, y: 50), control2: CGPoint(x: 54, y: 50))
    catPath.addCurve(to: CGPoint(x: 47, y: 50), control1: CGPoint(x: 52, y: 54), control2: CGPoint(x: 49, y: 53))
    catPath.addCurve(to: CGPoint(x: 51, y: 33), control1: CGPoint(x: 52, y: 45), control2: CGPoint(x: 53, y: 39))
    catPath.addLine(to: CGPoint(x: 52, y: 17))
    catPath.addCurve(to: CGPoint(x: 47, y: 15), control1: CGPoint(x: 52, y: 14), control2: CGPoint(x: 49, y: 13))
    catPath.addLine(to: CGPoint(x: 37, y: 24))
    catPath.addCurve(to: CGPoint(x: 28, y: 24), control1: CGPoint(x: 34, y: 23), control2: CGPoint(x: 31, y: 23))
    catPath.closeSubpath()

    // White sticker halo
    cg.setStrokeColor(red: 1.0, green: 1.0, blue: 0.99, alpha: 1.0)
    cg.setLineWidth(6.5)
    cg.setLineJoin(.round)
    cg.addPath(catPath)
    cg.strokePath()

    // Ink fill (#050505)
    cg.setFillColor(red: 0.02, green: 0.02, blue: 0.02, alpha: 1.0)
    cg.addPath(catPath)
    cg.fillPath()

    // Golden amber eyes (#E9B53A)
    cg.setStrokeColor(red: 0.914, green: 0.710, blue: 0.227, alpha: 1.0)
    cg.setLineWidth(3.2)
    cg.strokeEllipse(in: CGRect(x: 21 - 4.6, y: 37 - 4.6, width: 9.2, height: 9.2))
    cg.strokeEllipse(in: CGRect(x: 37 - 4.6, y: 36 - 4.6, width: 9.2, height: 9.2))
    cg.restoreGState()

    // 4. Crisp miniature macOS arrow cursor badge at top-right so it unmistakably reads "Cat Cursor"
    cg.saveGState()
    cg.translateBy(x: 705, y: 210)
    let arrow = CGMutablePath()
    arrow.move(to: CGPoint(x: 0, y: 0))
    arrow.addLine(to: CGPoint(x: 0, y: 120))
    arrow.addLine(to: CGPoint(x: 32, y: 92))
    arrow.addLine(to: CGPoint(x: 54, y: 142))
    arrow.addLine(to: CGPoint(x: 74, y: 133))
    arrow.addLine(to: CGPoint(x: 52, y: 83))
    arrow.addLine(to: CGPoint(x: 92, y: 83))
    arrow.closeSubpath()

    cg.setStrokeColor(red: 1, green: 1, blue: 1, alpha: 1)
    cg.setLineWidth(14)
    cg.setLineJoin(.round)
    cg.addPath(arrow)
    cg.strokePath()

    cg.setFillColor(red: 0.05, green: 0.05, blue: 0.05, alpha: 1)
    cg.addPath(arrow)
    cg.fillPath()
    cg.restoreGState()

    guard let image = cg.makeImage() else { return nil }
    let rep = NSBitmapImageRep(cgImage: image)
    return rep.representation(using: .png, properties: [:])
}

let specs: [(name: String, px: Int)] = [
    ("icon_16x16.png", 16),
    ("icon_16x16@2x.png", 32),
    ("icon_32x32.png", 32),
    ("icon_32x32@2x.png", 64),
    ("icon_128x128.png", 128),
    ("icon_128x128@2x.png", 256),
    ("icon_256x256.png", 256),
    ("icon_256x256@2x.png", 512),
    ("icon_512x512.png", 512),
    ("icon_512x512@2x.png", 1024)
]

for spec in specs {
    guard let png = renderIcon(pixelSize: spec.px) else {
        fputs("Failed to render \(spec.name)\n", stderr)
        exit(1)
    }
    try png.write(to: iconsetDir.appendingPathComponent(spec.name))
}

try FileManager.default.createDirectory(
    at: outputICNS.deletingLastPathComponent(),
    withIntermediateDirectories: true
)

let proc = Process()
proc.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
proc.arguments = ["-c", "icns", iconsetDir.path, "-o", outputICNS.path]
try proc.run()
proc.waitUntilExit()

try? FileManager.default.removeItem(at: tempDir)
exit(proc.terminationStatus)
