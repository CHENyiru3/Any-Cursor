// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import AppKit

/// Compact, transparent, 100% click-through floating overlay panel that spans all macOS Spaces and full-screen apps
/// while staying completely invisible to macOS hover tracking, tooltips, popovers, and window-occlusion checks.
final class ClickThroughOverlayWindow: NSPanel {
    /// Above normal windows (0) & standard floating panels (3), strictly BELOW status popups (25),
    /// pop-up menus/popovers (101), tooltips (102), and ScreenSaver (1000) so hover pop-outs never break!
    static let companionOverlayLevel = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.floatingWindow)) + 1)
    /// Elevated level used ONLY while the 2-minute away Screen Protection Scene is active (still below ScreenSaver 1000).
    static let screenSceneOverlayLevel = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.statusWindow)) - 1)

    let canvasView: CanvasReplayView

    init(size: CGSize) {
        let rect = NSRect(origin: .zero, size: size)
        self.canvasView = CanvasReplayView(frame: rect)

        super.init(
            contentRect: rect,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )

        isFloatingPanel = false
        becomesKeyOnlyIfNeeded = true
        worksWhenModal = false
        level = Self.companionOverlayLevel
        collectionBehavior = [
            .canJoinAllSpaces,
            .fullScreenAuxiliary,
            .transient,
            .ignoresCycle
        ]
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        acceptsMouseMovedEvents = false
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        animationBehavior = .none

        canvasView.autoresizingMask = [.width, .height]
        contentView = canvasView
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    func setScreenSceneLevel(_ active: Bool) {
        let target = active ? Self.screenSceneOverlayLevel : Self.companionOverlayLevel
        if level != target {
            level = target
        }
    }

    /// Positions the window using unified top-down world coordinates `(worldLeft, worldTop)`
    /// relative to `referenceMaxY` (the primary screen's Cocoa `frame.maxY`).
    func placeInWorld(left worldLeft: Double, top worldTop: Double, width: Double, height: Double, referenceMaxY: Double) {
        let w = ceil(width)
        let h = ceil(height)
        let cocoaX = round(worldLeft)
        let cocoaY = round(referenceMaxY - worldTop - h)
        let targetFrame = NSRect(x: cocoaX, y: cocoaY, width: w, height: h)
        if frame != targetFrame {
            setFrame(targetFrame, display: false)
        }
    }
}
