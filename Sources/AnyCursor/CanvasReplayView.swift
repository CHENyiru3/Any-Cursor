// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import CoreGraphics
import AppKit

/// Replays compact Float64 Canvas 2D command buffers emitted by `HostBridge` directly into CoreGraphics.
/// Preserves exact HTML5 Canvas 2D path & CTM semantics (paths live in root view space and survive fill/stroke/clip/restore).
enum CanvasCommandPlayer {
    static let opSave = 1
    static let opRestore = 2
    static let opTranslate = 3
    static let opScale = 4
    static let opRotate = 5
    static let opTransform = 6
    static let opBeginPath = 7
    static let opClosePath = 8
    static let opMoveTo = 9
    static let opLineTo = 10
    static let opQuadTo = 11
    static let opBezierTo = 12
    static let opArc = 13
    static let opEllipse = 14
    static let opRect = 15
    static let opFill = 16
    static let opStroke = 17
    static let opClip = 18

    static func replay(commands: UnsafeBufferPointer<Double>, count: Int, in cg: CGContext) {
        let limit = min(count, commands.count)
        guard limit > 0 else { return }

        var ctm = CGAffineTransform.identity
        var ctmStack: [CGAffineTransform] = []
        ctmStack.reserveCapacity(16)
        var path = CGMutablePath()

        cg.saveGState()
        defer {
            // Unwind any unbalanced JS saves + our outer state
            for _ in 0..<ctmStack.count {
                cg.restoreGState()
            }
            cg.restoreGState()
        }

        var i = 0
        while i < limit {
            let op = Int(commands[i])
            i += 1

            switch op {
            case opSave:
                cg.saveGState()
                ctmStack.append(ctm)

            case opRestore:
                if let prev = ctmStack.popLast() {
                    ctm = prev
                    cg.restoreGState()
                }

            case opTranslate:
                guard i + 2 <= limit else { return }
                let tx = commands[i]
                let ty = commands[i + 1]
                i += 2
                ctm = ctm.translatedBy(x: tx, y: ty)

            case opScale:
                guard i + 2 <= limit else { return }
                let sx = commands[i]
                let sy = commands[i + 1]
                i += 2
                ctm = ctm.scaledBy(x: sx, y: sy)

            case opRotate:
                guard i + 1 <= limit else { return }
                let ang = commands[i]
                i += 1
                ctm = ctm.rotated(by: ang)

            case opTransform:
                guard i + 6 <= limit else { return }
                let m = CGAffineTransform(
                    a: commands[i],
                    b: commands[i + 1],
                    c: commands[i + 2],
                    d: commands[i + 3],
                    tx: commands[i + 4],
                    ty: commands[i + 5]
                )
                i += 6
                ctm = m.concatenating(ctm)

            case opBeginPath:
                path = CGMutablePath()

            case opClosePath:
                if !path.isEmpty {
                    path.closeSubpath()
                }

            case opMoveTo:
                guard i + 2 <= limit else { return }
                let pt = CGPoint(x: commands[i], y: commands[i + 1])
                i += 2
                path.move(to: pt, transform: ctm)

            case opLineTo:
                guard i + 2 <= limit else { return }
                let pt = CGPoint(x: commands[i], y: commands[i + 1])
                i += 2
                if path.isEmpty {
                    path.move(to: pt, transform: ctm)
                } else {
                    path.addLine(to: pt, transform: ctm)
                }

            case opQuadTo:
                guard i + 4 <= limit else { return }
                let cp = CGPoint(x: commands[i], y: commands[i + 1])
                let pt = CGPoint(x: commands[i + 2], y: commands[i + 3])
                i += 4
                if path.isEmpty {
                    path.move(to: cp, transform: ctm)
                }
                path.addQuadCurve(to: pt, control: cp, transform: ctm)

            case opBezierTo:
                guard i + 6 <= limit else { return }
                let cp1 = CGPoint(x: commands[i], y: commands[i + 1])
                let cp2 = CGPoint(x: commands[i + 2], y: commands[i + 3])
                let pt = CGPoint(x: commands[i + 4], y: commands[i + 5])
                i += 6
                if path.isEmpty {
                    path.move(to: cp1, transform: ctm)
                }
                path.addCurve(to: pt, control1: cp1, control2: cp2, transform: ctm)

            case opArc:
                guard i + 6 <= limit else { return }
                let cx = commands[i]
                let cy = commands[i + 1]
                let radius = commands[i + 2]
                let startAngle = commands[i + 3]
                let endAngle = commands[i + 4]
                let anticlockwise = commands[i + 5] != 0
                i += 6
                appendArc(
                    to: path,
                    center: CGPoint(x: cx, y: cy),
                    radius: radius,
                    startAngle: startAngle,
                    endAngle: endAngle,
                    anticlockwise: anticlockwise,
                    transform: ctm
                )

            case opEllipse:
                guard i + 8 <= limit else { return }
                let cx = commands[i]
                let cy = commands[i + 1]
                let rx = commands[i + 2]
                let ry = commands[i + 3]
                let rot = commands[i + 4]
                let startAngle = commands[i + 5]
                let endAngle = commands[i + 6]
                let anticlockwise = commands[i + 7] != 0
                i += 8
                let ellipseTransform = ctm
                    .translatedBy(x: cx, y: cy)
                    .rotated(by: rot)
                    .scaledBy(x: rx, y: ry)
                appendArc(
                    to: path,
                    center: .zero,
                    radius: 1.0,
                    startAngle: startAngle,
                    endAngle: endAngle,
                    anticlockwise: anticlockwise,
                    transform: ellipseTransform
                )

            case opRect:
                guard i + 4 <= limit else { return }
                let rect = CGRect(
                    x: commands[i],
                    y: commands[i + 1],
                    width: commands[i + 2],
                    height: commands[i + 3]
                )
                i += 4
                path.addRect(rect, transform: ctm)

            case opFill:
                guard i + 4 <= limit else { return }
                let r = commands[i]
                let g = commands[i + 1]
                let b = commands[i + 2]
                let a = commands[i + 3]
                i += 4
                if !path.isEmpty {
                    cg.setFillColor(red: r, green: g, blue: b, alpha: a)
                    cg.beginPath()
                    cg.addPath(path)
                    cg.fillPath()
                }

            case opStroke:
                guard i + 7 <= limit else { return }
                let r = commands[i]
                let g = commands[i + 1]
                let b = commands[i + 2]
                let a = commands[i + 3]
                let lw = commands[i + 4]
                let capCode = Int(commands[i + 5])
                let joinCode = Int(commands[i + 6])
                i += 7
                if !path.isEmpty {
                    let det = ctm.a * ctm.d - ctm.b * ctm.c
                    if abs(det) > 1e-8, let localPath = path.copy(using: [ctm.inverted()]) {
                        cg.saveGState()
                        cg.concatenate(ctm)
                        cg.setStrokeColor(red: r, green: g, blue: b, alpha: a)
                        cg.setLineWidth(lw)
                        cg.setLineCap(capCode == 1 ? .round : capCode == 2 ? .square : .butt)
                        cg.setLineJoin(joinCode == 1 ? .round : joinCode == 2 ? .bevel : .miter)
                        cg.beginPath()
                        cg.addPath(localPath)
                        cg.strokePath()
                        cg.restoreGState()
                    }
                }

            case opClip:
                if !path.isEmpty {
                    cg.beginPath()
                    cg.addPath(path)
                    cg.clip()
                }

            default:
                return
            }
        }
    }

    private static func appendArc(
        to path: CGMutablePath,
        center: CGPoint,
        radius: CGFloat,
        startAngle: CGFloat,
        endAngle: CGFloat,
        anticlockwise: Bool,
        transform: CGAffineTransform
    ) {
        guard radius > 0 else { return }
        let tau = CGFloat.pi * 2
        let sweep = anticlockwise ? (startAngle - endAngle) : (endAngle - startAngle)

        // Full circle (>= 2π): split into two π arcs so CoreGraphics never collapses 2π mod 2π to 0.
        if sweep >= tau - 1e-5 {
            let dir: CGFloat = anticlockwise ? -1 : 1
            let midAngle = startAngle + dir * .pi
            let fullEnd = startAngle + dir * tau
            path.addArc(
                center: center,
                radius: radius,
                startAngle: startAngle,
                endAngle: midAngle,
                clockwise: anticlockwise,
                transform: transform
            )
            path.addArc(
                center: center,
                radius: radius,
                startAngle: midAngle,
                endAngle: fullEnd,
                clockwise: anticlockwise,
                transform: transform
            )
        } else {
            path.addArc(
                center: center,
                radius: radius,
                startAngle: startAngle,
                endAngle: endAngle,
                clockwise: anticlockwise,
                transform: transform
            )
        }
    }
}

final class CanvasReplayView: NSView {
    private var buffer: [Double] = []
    private var commandCount: Int = 0

    override var isFlipped: Bool { true }
    override var isOpaque: Bool { false }
    override var acceptsFirstResponder: Bool { false }
    override func hitTest(_ point: NSPoint) -> NSView? { nil }

    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        wantsLayer = true
        layer?.isOpaque = false
        layer?.backgroundColor = NSColor.clear.cgColor
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    func updateCommands(from source: UnsafePointer<Double>?, count: Int) {
        guard let source = source, count > 0 else {
            if commandCount != 0 {
                commandCount = 0
                needsDisplay = true
            }
            return
        }
        if buffer.count < count {
            buffer = [Double](repeating: 0, count: max(count, buffer.count * 2, 1024))
        }
        buffer.withUnsafeMutableBufferPointer { dst in
            dst.baseAddress?.update(from: source, count: count)
        }
        commandCount = count
        needsDisplay = true
    }

    func clear() {
        if commandCount != 0 {
            commandCount = 0
            needsDisplay = true
        }
    }

    override func draw(_ dirtyRect: NSRect) {
        guard let cg = NSGraphicsContext.current?.cgContext, commandCount > 0 else { return }
        cg.setAllowsAntialiasing(true)
        cg.setShouldAntialias(true)
        buffer.withUnsafeBufferPointer { ptr in
            CanvasCommandPlayer.replay(commands: ptr, count: commandCount, in: cg)
        }
    }
}
