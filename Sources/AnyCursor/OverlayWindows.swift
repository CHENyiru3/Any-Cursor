// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import AppKit

/// Compact, transparent, 100% click-through floating overlay panel that spans all macOS Spaces and full-screen apps.
final class ClickThroughOverlayWindow: NSPanel {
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

        isFloatingPanel = true
        level = .screenSaver
        collectionBehavior = [
            .canJoinAllSpaces,
            .fullScreenAuxiliary,
            .stationary,
            .ignoresCycle
        ]
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        animationBehavior = .none

        canvasView.autoresizingMask = [.width, .height]
        contentView = canvasView
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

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
