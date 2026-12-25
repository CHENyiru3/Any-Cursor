// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import AppKit
import CoreAudio
import IOKit.pwr_mgt
import QuartzCore
import SwiftUI

final class AppDelegate: NSObject, NSApplicationDelegate {
    private let prefs = Preferences.shared
    private var bridge: JSEngineBridge!

    private var companionWindow: ClickThroughOverlayWindow!
    private var cursorWindow: ClickThroughOverlayWindow!
    private var settingsWindow: NSWindow?
    private var statusItem: NSStatusItem!

    private var globalMonitors: [Any] = []
    private var localMonitors: [Any] = []
    private var frameTimer: Timer?
    private var currentFPS: Int = 0
    private var maxDisplayFPS: Int = 120
    private var lastTickTime: CFTimeInterval = CACurrentMediaTime()
    private var lastObservedCocoaMouse: NSPoint = .zero
    private var idleFramesCount: Int = 0
    private var chaseFramesRemaining: Int = 0
    private var leftDownOrigin: NSPoint?
    private var leftDownTime: CFTimeInterval = 0
    private var isLeftDragging: Bool = false
    private var lastPressureStage: Int = 0
    private var isTickingFrame: Bool = false

    // 2-minute away Screen Protection Scene, video-playback suppression & privacy-safe keystroke rhythm counter
    private var screenSceneArmedForCurrentIdle: Bool = true
    private var isManualScreenScenePreview: Bool = false
    private var manualSceneGraceUntil: CFTimeInterval = 0
    private var manualSceneOrigin: NSPoint = .zero
    private var lastVideoCheckTime: CFTimeInterval = -100
    private var cachedVideoPlaying: Bool = false
    private var lastVideoActiveTime: CFTimeInterval = -1e9
    private var lastKeyDownCounter: UInt32 = CGEventSource.counterForEventType(.combinedSessionState, eventType: .keyDown)

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)

        bridge = JSEngineBridge()
        refreshEngineCatalog()
        bridge.applyPreferences(prefs)
        updateDesktopBounds()

        companionWindow = ClickThroughOverlayWindow(size: CGSize(width: 220, height: 220))
        cursorWindow = ClickThroughOverlayWindow(size: CGSize(width: 96, height: 96))

        setupStatusBarMenu()
        installInputMonitors()

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(screensDidChange),
            name: NSApplication.didChangeScreenParametersNotification,
            object: nil
        )

        prefs.onChanged = { [weak self] in
            self?.handlePreferencesChanged()
        }

        // Seed initial mouse position right beside the live Mac cursor
        lastKeyDownCounter = CGEventSource.counterForEventType(.combinedSessionState, eventType: .keyDown)
        let mouse = NSEvent.mouseLocation
        lastObservedCocoaMouse = mouse
        updateActiveScreenBounds(for: mouse)
        let world = cocoaToWorld(mouse)
        let nowMs = CACurrentMediaTime() * 1000.0
        bridge.pointerMove(x: world.x, y: world.y, nowMs: nowMs)

        applyVisibilityAndFrameRate(targetFPS: maxDisplayFPS)

        // Show Settings window on very first launch, or if --settings flag is passed
        if prefs.isFirstLaunch || CommandLine.arguments.contains("--settings") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self] in
                self?.openSettingsWindow()
            }
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        openSettingsWindow()
        return true
    }

    func applicationWillTerminate(_ notification: Notification) {
        for m in globalMonitors { NSEvent.removeMonitor(m) }
        for m in localMonitors { NSEvent.removeMonitor(m) }
        frameTimer?.invalidate()
    }

    // MARK: - Multi-Monitor Coordinate Conversion

    private var primaryScreenMaxY: Double {
        Double(NSScreen.screens.first?.frame.maxY ?? 1080)
    }

    private func cocoaToWorld(_ pt: NSPoint) -> (x: Double, y: Double) {
        return (Double(pt.x), primaryScreenMaxY - Double(pt.y))
    }

    @objc private func screensDidChange() {
        updateDesktopBounds()
    }

    private func updateDesktopBounds() {
        let screens = NSScreen.screens
        guard !screens.isEmpty else { return }
        maxDisplayFPS = min(120, max(60, screens.map { $0.maximumFramesPerSecond }.max() ?? 60))
        let refMaxY = primaryScreenMaxY
        var minX = Double.infinity
        var minY = Double.infinity
        var maxX = -Double.infinity
        var maxY = -Double.infinity

        for screen in screens {
            let f = screen.frame
            let sx0 = Double(f.minX)
            let sx1 = Double(f.maxX)
            let sy0 = refMaxY - Double(f.maxY)
            let sy1 = refMaxY - Double(f.minY)
            minX = min(minX, sx0)
            maxX = max(maxX, sx1)
            minY = min(minY, sy0)
            maxY = max(maxY, sy1)
        }
        bridge.setDesktopBounds(minX: minX, minY: minY, maxX: maxX, maxY: maxY)
        updateActiveScreenBounds(for: NSEvent.mouseLocation)
    }

    private func updateActiveScreenBounds(for cocoaPt: NSPoint) {
        let screens = NSScreen.screens
        guard !screens.isEmpty else { return }
        let active = screens.first(where: { NSMouseInRect(cocoaPt, $0.frame, false) })
            ?? NSScreen.main
            ?? screens[0]
        let f = active.frame
        let refMaxY = primaryScreenMaxY
        bridge.setActiveScreenBounds(
            left: Double(f.minX),
            top: refMaxY - Double(f.maxY),
            width: Double(f.width),
            height: Double(f.height)
        )
    }

    /// Zero-permission system-wide human idle time across mouse, trackpad, scroll, and keyboard.
    private func systemHumanIdleSeconds() -> Double {
        let types: [CGEventType] = [
            .mouseMoved,
            .leftMouseDown,
            .rightMouseDown,
            .otherMouseDown,
            .leftMouseDragged,
            .rightMouseDragged,
            .scrollWheel,
            .keyDown,
            .flagsChanged
        ]
        var minIdle = Double.greatestFiniteMagnitude
        for t in types {
            let sec = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: t)
            if sec.isFinite && sec >= 0 && sec < minIdle {
                minIdle = sec
            }
        }
        return minIdle == .greatestFiniteMagnitude ? 0 : minIdle
    }

    /// Zero-permission macOS video playback detector:
    /// 1. Checks IOKit power management assertions (`PreventUserIdleDisplaySleep` / `NoDisplaySleepAssertion`)
    ///    created by all macOS browsers (Safari, Firefox, Chrome, Arc — even muted!), QuickTime, IINA, VLC, TV, Zoom, FaceTime.
    /// 2. Fallback: detects active CoreAudio output while a full-screen video/app space covers the active display.
    private func isVideoPlayingOnSystem(now: CFTimeInterval) -> Bool {
        if now - lastVideoCheckTime < 1.5 {
            return cachedVideoPlaying
        }
        lastVideoCheckTime = now

        let myPID = Int(ProcessInfo.processInfo.processIdentifier)
        var detected = false

        var byProc: Unmanaged<CFDictionary>?
        if IOPMCopyAssertionsByProcess(&byProc) == kIOReturnSuccess,
           let procDict = byProc?.takeRetainedValue() as? [Int: [[String: Any]]] {
            outer: for (pid, assertions) in procDict where pid != myPID {
                for item in assertions {
                    let type = item[kIOPMAssertionTypeKey as String] as? String ?? ""
                    if type == (kIOPMAssertionTypePreventUserIdleDisplaySleep as String) ||
                       type == (kIOPMAssertionTypeNoDisplaySleep as String) ||
                       type == "PreventUserIdleDisplaySleep" ||
                       type == "NoDisplaySleepAssertion" {
                        detected = true
                        break outer
                    }
                }
            }
        } else {
            var statusDict: Unmanaged<CFDictionary>?
            if IOPMCopyAssertionsStatus(&statusDict) == kIOReturnSuccess,
               let dict = statusDict?.takeRetainedValue() as? [String: Any],
               let preventDisplay = dict["PreventUserIdleDisplaySleep"] as? NSNumber,
               preventDisplay.intValue > 0 {
                detected = true
            }
        }

        if !detected && isActiveScreenInFullScreenApp() && isDefaultAudioOutputRunning() {
            detected = true
        }

        cachedVideoPlaying = detected
        if detected {
            lastVideoActiveTime = now
        }
        return detected
    }

    private func isDefaultAudioOutputRunning() -> Bool {
        var devID = AudioDeviceID(0)
        var size = UInt32(MemoryLayout<AudioDeviceID>.size)
        var addr = AudioObjectPropertyAddress(
            mSelector: kAudioHardwarePropertyDefaultOutputDevice,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        guard AudioObjectGetPropertyData(
            AudioObjectID(kAudioObjectSystemObject),
            &addr,
            0,
            nil,
            &size,
            &devID
        ) == noErr, devID != 0 else {
            return false
        }
        var running: UInt32 = 0
        var rSize = UInt32(MemoryLayout<UInt32>.size)
        var rAddr = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyDeviceIsRunningSomewhere,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        guard AudioObjectGetPropertyData(devID, &rAddr, 0, nil, &rSize, &running) == noErr else {
            return false
        }
        return running != 0
    }

    private func isActiveScreenInFullScreenApp() -> Bool {
        let mouse = NSEvent.mouseLocation
        guard let active = NSScreen.screens.first(where: { NSMouseInRect(mouse, $0.frame, false) }) ?? NSScreen.main else {
            return false
        }
        // In a macOS Full-Screen Space / full-screen video player, the menu bar hides so visibleFrame.height == frame.height
        let menuBarHidden = abs(active.visibleFrame.height - active.frame.height) < 1.0 &&
                            abs(active.visibleFrame.width - active.frame.width) < 1.0
        return menuBarHidden
    }

    private func startManualScreenScenePreview() {
        guard prefs.isEnabled else { return }
        let mouse = NSEvent.mouseLocation
        updateActiveScreenBounds(for: mouse)
        isManualScreenScenePreview = true
        manualSceneGraceUntil = CACurrentMediaTime() + 0.85
        manualSceneOrigin = mouse
        idleFramesCount = 0
        applyVisibilityAndFrameRate(targetFPS: 60)
        bridge.startScreenScene()
    }

    // MARK: - Engine & Preferences Sync

    private func refreshEngineCatalog() {
        let coats = bridge.fetchCoats()
        let cursors = bridge.fetchCursorStyles()
        let clips = bridge.fetchClips()

        prefs.availableCoats = coats
        prefs.availableCursorStyles = cursors
        prefs.availableClips = clips

        if !coats.isEmpty && !coats.contains(where: { $0.id == prefs.selectedCoat }) {
            prefs.selectedCoat = coats[0].id
        }
        if !cursors.isEmpty && !cursors.contains(where: { $0.id == prefs.cursorStyle }) {
            prefs.cursorStyle = "arrow"
        }
    }

    private func handlePreferencesChanged() {
        bridge.applyPreferences(prefs)
        rebuildStatusMenu()

        if !prefs.isEnabled {
            companionWindow.orderOut(nil)
            cursorWindow.orderOut(nil)
            frameTimer?.invalidate()
            frameTimer = nil
            currentFPS = 0
        } else {
            idleFramesCount = 0
            applyVisibilityAndFrameRate(targetFPS: 60)
        }
    }

    // MARK: - Adaptive Frame Loop (60 FPS active -> 15 FPS when sleeping/still)

    private func applyVisibilityAndFrameRate(targetFPS: Int) {
        guard prefs.isEnabled else { return }
        if !companionWindow.isVisible {
            companionWindow.orderFrontRegardless()
        }
        guard currentFPS != targetFPS || frameTimer == nil else { return }
        currentFPS = targetFPS
        frameTimer?.invalidate()
        lastTickTime = CACurrentMediaTime()

        let timer = Timer(timeInterval: 1.0 / Double(targetFPS), repeats: true) { [weak self] _ in
            self?.tickFrame()
        }
        timer.tolerance = (targetFPS >= 90) ? 0.0005 : ((targetFPS <= 20) ? 0.012 : 0.002)
        RunLoop.main.add(timer, forMode: .common)
        frameTimer = timer
    }

    private func tickFrame() {
        guard prefs.isEnabled, !isTickingFrame else { return }
        isTickingFrame = true
        defer { isTickingFrame = false }

        let now = CACurrentMediaTime()
        let dt = min(0.05, max(1.0 / 240.0, now - lastTickTime))
        lastTickTime = now
        let nowMs = now * 1000.0

        // Fallback mouse position poll so Mission Control / menu tracking stays seamless
        let liveMouse = NSEvent.mouseLocation
        let mouseMoved: Bool
        if abs(liveMouse.x - lastObservedCocoaMouse.x) > 0.25 || abs(liveMouse.y - lastObservedCocoaMouse.y) > 0.25 {
            lastObservedCocoaMouse = liveMouse
            let world = cocoaToWorld(liveMouse)
            bridge.pointerMove(x: world.x, y: world.y, nowMs: nowMs)
            mouseMoved = true
            chaseFramesRemaining = 24
        } else {
            mouseMoved = false
            if chaseFramesRemaining > 0 { chaseFramesRemaining -= 1 }
        }

        // Privacy-safe zero-permission typing pace detection (reads ONLY anonymous hardware keyDown count, NEVER key content!)
        let liveKeyCount = CGEventSource.counterForEventType(.combinedSessionState, eventType: .keyDown)
        let typedThisTick: Bool
        if liveKeyCount != lastKeyDownCounter {
            let rawDelta = Int(liveKeyCount &- lastKeyDownCounter)
            lastKeyDownCounter = liveKeyCount
            if rawDelta > 0 {
                bridge.onKeystrokes(count: min(rawDelta, 6), nowMs: nowMs)
                typedThisTick = true
            } else {
                typedThisTick = false
            }
        } else {
            typedThisTick = false
        }

        // Check system-wide idle timer (mouse + keyboard) & active video playback for the 2-minute Screen Protection Scene!
        let sysIdle = systemHumanIdleSeconds()
        if sysIdle < 1.0 || typedThisTick {
            screenSceneArmedForCurrentIdle = true
        }
        let videoSuppressed = prefs.pauseSceneDuringVideo && isVideoPlayingOnSystem(now: now)
        let secondsSinceVideoEnded = now - lastVideoActiveTime

        if bridge.isScreenSceneActive() {
            if isManualScreenScenePreview {
                let movedDist = hypot(liveMouse.x - manualSceneOrigin.x, liveMouse.y - manualSceneOrigin.y)
                let afterGrace = now >= manualSceneGraceUntil
                if typedThisTick || movedDist > (afterGrace ? 6.0 : 28.0) || (afterGrace && sysIdle < 0.2) {
                    isManualScreenScenePreview = false
                    bridge.dismissScreenScene()
                }
            } else if mouseMoved || typedThisTick || sysIdle < 0.45 || videoSuppressed {
                bridge.dismissScreenScene()
            }
        } else if prefs.screenSceneEnabled &&
                  screenSceneArmedForCurrentIdle &&
                  !videoSuppressed &&
                  sysIdle >= prefs.screenSceneDelaySeconds &&
                  (!prefs.pauseSceneDuringVideo || secondsSinceVideoEnded >= prefs.screenSceneDelaySeconds) {
            screenSceneArmedForCurrentIdle = false
            isManualScreenScenePreview = false
            updateActiveScreenBounds(for: liveMouse)
            bridge.startScreenScene()
        }

        guard let frame = bridge.stepFrame(dtSec: dt, nowMs: nowMs) else { return }

        let refMaxY = primaryScreenMaxY

        // Synchronize window position + layer redraw in one atomic transaction so fast cursor motion has zero 1-frame skew!
        CATransaction.begin()
        CATransaction.setDisableActions(true)

        companionWindow.setScreenSceneLevel(frame.elevateScreenScene)
        companionWindow.placeInWorld(
            left: frame.winLeft,
            top: frame.winTop,
            width: frame.winWidth,
            height: frame.winHeight,
            referenceMaxY: refMaxY
        )
        companionWindow.canvasView.updateCommands(
            from: frame.companionBufferPtr,
            count: frame.companionCmdLen
        )
        if !companionWindow.isVisible {
            companionWindow.orderFrontRegardless()
        }

        // 2. Update Separate Mouse Cursor Toy Window (0 VRAM when Default Arrow is selected!)
        if frame.cursorNeedsOverlay && frame.cursorCmdLen > 0 {
            cursorWindow.placeInWorld(
                left: frame.cursorWinLeft,
                top: frame.cursorWinTop,
                width: frame.cursorWinWidth,
                height: frame.cursorWinHeight,
                referenceMaxY: refMaxY
            )
            cursorWindow.canvasView.updateCommands(
                from: frame.cursorBufferPtr,
                count: frame.cursorCmdLen
            )
            if !cursorWindow.isVisible {
                cursorWindow.orderFrontRegardless()
            }
        } else if cursorWindow.isVisible {
            cursorWindow.canvasView.clear()
            cursorWindow.orderOut(nil)
        }

        CATransaction.commit()

        if prefs.currentStateLabel != frame.state {
            prefs.currentStateLabel = frame.state
        }

        // 3. Three-tier Adaptive Eco Frame Rate:
        //    - ProMotion 120 FPS (or display max) while actively moving/chasing cursor
        //    - 60 FPS while awake in place or playing Screen Scene
        //    - 20 FPS when peacefully settled in sleep
        if frame.isScreenScene {
            idleFramesCount = 0
            let sceneFPS = frame.elevateScreenScene ? 45 : 60
            if currentFPS != sceneFPS {
                applyVisibilityAndFrameRate(targetFPS: sceneFPS)
            }
        } else if mouseMoved || chaseFramesRemaining > 0 || frame.away > 3.0 {
            idleFramesCount = 0
            if currentFPS != maxDisplayFPS {
                applyVisibilityAndFrameRate(targetFPS: maxDisplayFPS)
            }
        } else if frame.state == "sleep" && frame.away < 36 {
            idleFramesCount += 1
            let ecoSleepFPS = videoSuppressed ? 12 : 20
            if idleFramesCount > 90 && currentFPS != ecoSleepFPS {
                applyVisibilityAndFrameRate(targetFPS: ecoSleepFPS)
            }
        } else {
            idleFramesCount = 0
            if currentFPS != 60 {
                applyVisibilityAndFrameRate(targetFPS: 60)
            }
        }
    }

    // MARK: - Global & Local Mouse Event Monitoring (No Accessibility TCC Required!)

    private func installInputMonitors() {
        let mask: NSEvent.EventTypeMask = [
            .mouseMoved,
            .leftMouseDown,
            .leftMouseUp,
            .leftMouseDragged,
            .rightMouseDown,
            .rightMouseUp,
            .rightMouseDragged,
            .otherMouseDown,
            .otherMouseUp,
            .otherMouseDragged,
            .scrollWheel,
            .pressure
        ]

        if let gm = NSEvent.addGlobalMonitorForEvents(matching: mask, handler: { [weak self] event in
            self?.handleMouseEvent(event)
        }) {
            globalMonitors.append(gm)
        }

        if let lm = NSEvent.addLocalMonitorForEvents(matching: mask, handler: { [weak self] event in
            self?.handleMouseEvent(event)
            return event
        }) {
            localMonitors.append(lm)
        }
    }

    private func handleMouseEvent(_ event: NSEvent) {
        guard prefs.isEnabled else { return }

        idleFramesCount = 0
        chaseFramesRemaining = 24
        screenSceneArmedForCurrentIdle = true
        if currentFPS != maxDisplayFPS && !bridge.isScreenSceneActive() {
            applyVisibilityAndFrameRate(targetFPS: maxDisplayFPS)
        }

        let cocoaPt = NSEvent.mouseLocation
        lastObservedCocoaMouse = cocoaPt
        let world = cocoaToWorld(cocoaPt)
        let now = CACurrentMediaTime()
        let nowMs = now * 1000.0

        if bridge.isScreenSceneActive() {
            if isManualScreenScenePreview {
                let dist = hypot(cocoaPt.x - manualSceneOrigin.x, cocoaPt.y - manualSceneOrigin.y)
                if now >= manualSceneGraceUntil && (dist > 6.0 || event.type != .mouseMoved) {
                    isManualScreenScenePreview = false
                    bridge.dismissScreenScene()
                } else if dist > 28.0 {
                    isManualScreenScenePreview = false
                    bridge.dismissScreenScene()
                }
            } else {
                bridge.dismissScreenScene()
            }
        }

        switch event.type {
        case .mouseMoved, .rightMouseDragged, .otherMouseDragged:
            bridge.pointerMove(x: world.x, y: world.y, nowMs: nowMs)
            // Immediate frame step on fresh motion eliminates RunLoop Timer phase latency!
            if now - lastTickTime >= (0.85 / Double(maxDisplayFPS)) {
                tickFrame()
            }

        case .leftMouseDragged:
            bridge.pointerMove(x: world.x, y: world.y, nowMs: nowMs)
            // Require deliberate drag distance so natural 1-10pt hand micro-movement during
            // clicks or double-clicks never cancels swats / Double Pounce!
            if !isLeftDragging {
                let origin = leftDownOrigin ?? cocoaPt
                let dist = hypot(cocoaPt.x - origin.x, cocoaPt.y - origin.y)
                let heldSec = (nowMs / 1000.0) - leftDownTime
                if dist >= 12.0 || (dist >= 7.0 && heldSec >= 0.15) {
                    isLeftDragging = true
                    bridge.dragStart(x: world.x, y: world.y, nowMs: nowMs)
                }
            }
            if now - lastTickTime >= (0.85 / Double(maxDisplayFPS)) {
                tickFrame()
            }

        case .leftMouseDown:
            leftDownOrigin = cocoaPt
            leftDownTime = nowMs / 1000.0
            isLeftDragging = false
            lastPressureStage = 1
            let chordBoth = (NSEvent.pressedMouseButtons & 0x3) == 0x3
            let side = chordBoth ? "both" : (event.modifierFlags.contains(.control) ? "right" : "left")
            bridge.mouseDown(
                side: side,
                x: world.x,
                y: world.y,
                nowMs: nowMs,
                clickCount: max(1, event.clickCount)
            )

        case .leftMouseUp:
            leftDownOrigin = nil
            lastPressureStage = 0
            if isLeftDragging {
                isLeftDragging = false
                bridge.dragEnd()
            }

        case .rightMouseDown:
            let chordBoth = (NSEvent.pressedMouseButtons & 0x3) == 0x3
            bridge.mouseDown(
                side: chordBoth ? "both" : "right",
                x: world.x,
                y: world.y,
                nowMs: nowMs,
                clickCount: max(1, event.clickCount)
            )

        case .otherMouseDown:
            bridge.mouseDown(
                side: "both",
                x: world.x,
                y: world.y,
                nowMs: nowMs,
                clickCount: max(1, event.clickCount)
            )

        case .pressure:
            // Force Touch trackpad deep press (stage 2) naturally triggers Double Pounce!
            if event.stage >= 2 && lastPressureStage < 2 && !isLeftDragging {
                lastPressureStage = event.stage
                bridge.mouseDown(side: "both", x: world.x, y: world.y, nowMs: nowMs, clickCount: 2)
            } else if event.stage < 2 {
                lastPressureStage = event.stage
            }

        case .scrollWheel:
            let mult: Double = event.hasPreciseScrollingDeltas ? 1.0 : 16.0
            bridge.scroll(
                dx: Double(event.scrollingDeltaX) * mult,
                dy: Double(event.scrollingDeltaY) * mult,
                nowMs: nowMs
            )

        default:
            break
        }
    }

    // MARK: - Menu Bar Status Item & Settings Window

    private func setupStatusBarMenu() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let button = statusItem.button {
            button.image = makeStatusBarCatIcon()
            button.image?.isTemplate = true
            button.toolTip = "Any-Cursor"
        }
        rebuildStatusMenu()
    }

    private func makeStatusBarCatIcon() -> NSImage {
        let size = NSSize(width: 18, height: 18)
        let img = NSImage(size: size, flipped: true) { _ in
            guard let cg = NSGraphicsContext.current?.cgContext else { return false }
            // Vector silhouette scaled from cat-cursor logo mark (viewBox 64x64 -> 18x18)
            cg.saveGState()
            let s: CGFloat = 18.0 / 64.0
            cg.scaleBy(x: s, y: s)

            let body = CGMutablePath()
            body.move(to: CGPoint(x: 9, y: 6))
            body.addLine(to: CGPoint(x: 9, y: 41))
            body.addCurve(to: CGPoint(x: 27, y: 53), control1: CGPoint(x: 10, y: 50), control2: CGPoint(x: 18, y: 54))
            body.addLine(to: CGPoint(x: 38, y: 52))
            body.addCurve(to: CGPoint(x: 51, y: 60), control1: CGPoint(x: 41, y: 56), control2: CGPoint(x: 45, y: 60))
            body.addCurve(to: CGPoint(x: 58, y: 52), control1: CGPoint(x: 56, y: 60), control2: CGPoint(x: 60, y: 56))
            body.addCurve(to: CGPoint(x: 47, y: 50), control1: CGPoint(x: 55, y: 49), control2: CGPoint(x: 50, y: 54))
            body.addCurve(to: CGPoint(x: 51, y: 33), control1: CGPoint(x: 52, y: 45), control2: CGPoint(x: 53, y: 39))
            body.addLine(to: CGPoint(x: 52, y: 15))
            body.addLine(to: CGPoint(x: 37, y: 24))
            body.addCurve(to: CGPoint(x: 28, y: 24), control1: CGPoint(x: 34, y: 23), control2: CGPoint(x: 31, y: 23))
            body.closeSubpath()

            // Cut out two round eyes using even-odd fill so macOS menu bar dark/light tint shines through!
            body.addEllipse(in: CGRect(x: 16.2, y: 32.2, width: 9.2, height: 9.2))
            body.addEllipse(in: CGRect(x: 32.2, y: 31.2, width: 9.2, height: 9.2))

            cg.setFillColor(NSColor.black.cgColor)
            cg.addPath(body)
            cg.drawPath(using: .eoFill)
            cg.restoreGState()
            return true
        }
        img.isTemplate = true
        return img
    }

    private func rebuildStatusMenu() {
        let menu = NSMenu()

        let toggleTitle = prefs.isEnabled ? "Any-Cursor: On" : "Any-Cursor: Paused"
        let toggleItem = NSMenuItem(title: toggleTitle, action: #selector(toggleEnabled), keyEquivalent: "e")
        toggleItem.target = self
        toggleItem.state = prefs.isEnabled ? .on : .off
        menu.addItem(toggleItem)

        menu.addItem(.separator())

        // Companion Animal & Coat submenu
        let coatMenu = NSMenu()
        for coat in prefs.availableCoats {
            let item = NSMenuItem(title: coat.label, action: #selector(selectCoatMenu(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = coat.id
            item.state = (coat.id == prefs.selectedCoat) ? .on : .off
            coatMenu.addItem(item)
        }
        let coatRoot = NSMenuItem(title: "Animal & Coat", action: nil, keyEquivalent: "")
        coatRoot.submenu = coatMenu
        menu.addItem(coatRoot)

        // Separate Mouse Cursor Style submenu
        let cursorMenu = NSMenu()
        for style in prefs.availableCursorStyles {
            let item = NSMenuItem(title: style.label, action: #selector(selectCursorStyleMenu(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = style.id
            item.state = (style.id == prefs.cursorStyle) ? .on : .off
            cursorMenu.addItem(item)
        }
        let cursorRoot = NSMenuItem(title: "Mouse Cursor Style", action: nil, keyEquivalent: "")
        cursorRoot.submenu = cursorMenu
        menu.addItem(cursorRoot)

        // Companion Size submenu
        let sizeMenu = NSMenu()
        for (label, scale) in [("Tiny (0.45x)", 0.45), ("Small (0.62x)", 0.62), ("Medium (0.80x)", 0.80), ("Large (1.00x)", 1.00)] {
            let item = NSMenuItem(title: label, action: #selector(selectScaleMenu(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = scale
            item.state = abs(prefs.companionScale - scale) < 0.04 ? .on : .off
            sizeMenu.addItem(item)
        }
        let sizeRoot = NSMenuItem(title: "Companion Size", action: nil, keyEquivalent: "")
        sizeRoot.submenu = sizeMenu
        menu.addItem(sizeRoot)

        // Playful Trick submenu
        let tricksMenu = NSMenu()
        for (id, label) in [
            ("typing", "Typing Wand Play"),
            ("pawBoth", "Double Pounce"),
            ("purr360", "Happy Spin"),
            ("spinFall", "Dizzy Tumble"),
            ("stretch", "Big Stretch"),
            ("roll", "Barrel Roll"),
            ("sleep", "Curl Up & Nap"),
            ("screenScene", "Start Full-Screen Ball Scene")
        ] {
            let item = NSMenuItem(title: label, action: #selector(triggerClipMenu(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = id
            tricksMenu.addItem(item)
        }
        let tricksRoot = NSMenuItem(title: "Do a Trick", action: nil, keyEquivalent: "")
        tricksRoot.submenu = tricksMenu
        menu.addItem(tricksRoot)

        menu.addItem(.separator())

        let settingsItem = NSMenuItem(title: "Customize Any-Cursor…", action: #selector(openSettingsWindow), keyEquivalent: ",")
        settingsItem.target = self
        menu.addItem(settingsItem)

        let pluginsItem = NSMenuItem(title: "Open Plugins Folder…", action: #selector(openPluginsFolder), keyEquivalent: "")
        pluginsItem.target = self
        menu.addItem(pluginsItem)

        let reloadItem = NSMenuItem(title: "Reload Plugins", action: #selector(reloadPlugins), keyEquivalent: "r")
        reloadItem.target = self
        menu.addItem(reloadItem)

        menu.addItem(.separator())

        let quitItem = NSMenuItem(title: "Quit Any-Cursor", action: #selector(quitApp), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)

        statusItem.menu = menu
    }

    @objc private func toggleEnabled() {
        prefs.isEnabled.toggle()
    }

    @objc private func selectCoatMenu(_ sender: NSMenuItem) {
        if let id = sender.representedObject as? String {
            prefs.selectedCoat = id
        }
    }

    @objc private func selectCursorStyleMenu(_ sender: NSMenuItem) {
        if let id = sender.representedObject as? String {
            prefs.cursorStyle = id
        }
    }

    @objc private func selectScaleMenu(_ sender: NSMenuItem) {
        if let scale = sender.representedObject as? Double {
            prefs.companionScale = scale
        }
    }

    @objc private func triggerClipMenu(_ sender: NSMenuItem) {
        if let clip = sender.representedObject as? String {
            if clip == "screenScene" {
                startManualScreenScenePreview()
            } else {
                idleFramesCount = 0
                applyVisibilityAndFrameRate(targetFPS: 60)
                bridge.triggerAction(clip)
            }
        }
    }

    @objc private func openPluginsFolder() {
        let dir = bridge.ensurePluginsDirectoryWithTemplates()
        NSWorkspace.shared.open(dir)
    }

    @objc private func reloadPlugins() {
        bridge.reloadEngine()
        refreshEngineCatalog()
        bridge.applyPreferences(prefs)
        updateDesktopBounds()
        let world = cocoaToWorld(NSEvent.mouseLocation)
        bridge.pointerMove(x: world.x, y: world.y, nowMs: CACurrentMediaTime() * 1000.0)
        rebuildStatusMenu()
    }

    @objc func openSettingsWindow() {
        if settingsWindow == nil {
            let rootView = SettingsView(
                prefs: prefs,
                bridge: bridge,
                onTriggerClip: { [weak self] clip in
                    if clip == "screenScene" {
                        self?.startManualScreenScenePreview()
                    } else {
                        self?.idleFramesCount = 0
                        self?.applyVisibilityAndFrameRate(targetFPS: 60)
                        self?.bridge.triggerAction(clip)
                    }
                },
                onOpenPlugins: { [weak self] in
                    self?.openPluginsFolder()
                },
                onReloadPlugins: { [weak self] in
                    self?.reloadPlugins()
                }
            )
            let hosting = NSHostingController(rootView: rootView)
            let win = NSWindow(contentViewController: hosting)
            win.title = "Any-Cursor — Companion & Cursor Settings"
            win.styleMask = [.titled, .closable, .miniaturizable]
            win.isReleasedWhenClosed = false
            win.center()
            settingsWindow = win
        }

        NSApp.activate(ignoringOtherApps: true)
        settingsWindow?.makeKeyAndOrderFront(nil)
    }

    @objc private func quitApp() {
        NSApp.terminate(nil)
    }
}
