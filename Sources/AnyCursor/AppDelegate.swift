// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import AppKit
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
    private var lastTickTime: CFTimeInterval = CACurrentMediaTime()
    private var lastObservedCocoaMouse: NSPoint = .zero
    private var idleFramesCount: Int = 0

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
        let mouse = NSEvent.mouseLocation
        lastObservedCocoaMouse = mouse
        let world = cocoaToWorld(mouse)
        let nowMs = CACurrentMediaTime() * 1000.0
        bridge.pointerMove(x: world.x, y: world.y, nowMs: nowMs)

        applyVisibilityAndFrameRate(targetFPS: 60)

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
        timer.tolerance = (targetFPS <= 20) ? 0.012 : 0.002
        RunLoop.main.add(timer, forMode: .common)
        frameTimer = timer
    }

    private func tickFrame() {
        guard prefs.isEnabled else { return }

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
        } else {
            mouseMoved = false
        }

        guard let frame = bridge.stepFrame(dtSec: dt, nowMs: nowMs) else { return }

        let refMaxY = primaryScreenMaxY

        // 1. Update Companion Window
        companionWindow.placeInWorld(
            left: frame.catX - frame.anchorX,
            top: frame.catY - frame.anchorY,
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
            let half = frame.cursorWinSize * 0.5
            cursorWindow.placeInWorld(
                left: frame.cursorX - half,
                top: frame.cursorY - half,
                width: frame.cursorWinSize,
                height: frame.cursorWinSize,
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

        if prefs.currentStateLabel != frame.state {
            prefs.currentStateLabel = frame.state
        }

        // 3. Adaptive Eco Throttling: drop to 12 FPS when sleeping, lying down, or peacefully sitting still
        let isRestingState = (frame.state == "sleep" || frame.state == "lieDown" || frame.state == "sit" || frame.state == "idle")
        if !mouseMoved && isRestingState && frame.away < 36 {
            idleFramesCount += 1
            if idleFramesCount > 60 && currentFPS != 12 {
                applyVisibilityAndFrameRate(targetFPS: 12)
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
            .scrollWheel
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
        if currentFPS != 60 {
            applyVisibilityAndFrameRate(targetFPS: 60)
        }

        let cocoaPt = NSEvent.mouseLocation
        lastObservedCocoaMouse = cocoaPt
        let world = cocoaToWorld(cocoaPt)
        let nowMs = CACurrentMediaTime() * 1000.0

        switch event.type {
        case .mouseMoved, .rightMouseDragged, .otherMouseDragged:
            bridge.pointerMove(x: world.x, y: world.y, nowMs: nowMs)

        case .leftMouseDragged:
            bridge.dragStart(x: world.x, y: world.y, nowMs: nowMs)
            bridge.pointerMove(x: world.x, y: world.y, nowMs: nowMs)

        case .leftMouseDown:
            let side = event.modifierFlags.contains(.control) ? "right" : "left"
            bridge.mouseDown(side: side, x: world.x, y: world.y, nowMs: nowMs)

        case .leftMouseUp:
            bridge.dragEnd()

        case .rightMouseDown:
            bridge.mouseDown(side: "right", x: world.x, y: world.y, nowMs: nowMs)

        case .otherMouseDown:
            bridge.mouseDown(side: "both", x: world.x, y: world.y, nowMs: nowMs)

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
            ("purr360", "Happy Spin"),
            ("spinFall", "Dizzy Tumble"),
            ("pawBoth", "Double Pounce"),
            ("stretch", "Big Stretch"),
            ("roll", "Barrel Roll"),
            ("sleep", "Curl Up & Nap")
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
            idleFramesCount = 0
            applyVisibilityAndFrameRate(targetFPS: 60)
            bridge.triggerAction(clip)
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
                    self?.idleFramesCount = 0
                    self?.applyVisibilityAndFrameRate(targetFPS: 60)
                    self?.bridge.triggerAction(clip)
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
