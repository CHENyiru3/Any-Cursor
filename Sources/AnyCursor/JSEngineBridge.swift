// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import Foundation
import JavaScriptCore

struct EngineFrameResult {
    let catX: Double
    let catY: Double
    let winLeft: Double
    let winTop: Double
    let winWidth: Double
    let winHeight: Double
    let anchorX: Double
    let anchorY: Double
    let state: String
    let away: Double
    let isScreenScene: Bool
    let elevateScreenScene: Bool
    let companionBufferPtr: UnsafePointer<Double>?
    let companionCmdLen: Int
    let cursorNeedsOverlay: Bool
    let cursorWinLeft: Double
    let cursorWinTop: Double
    let cursorWinWidth: Double
    let cursorWinHeight: Double
    let cursorWinSize: Double
    let cursorX: Double
    let cursorY: Double
    let cursorBufferPtr: UnsafePointer<Double>?
    let cursorCmdLen: Int
}

final class JSEngineBridge {
    private var context: JSContext!
    private var hostBridge: JSValue!

    static var userPluginsDirectory: URL {
        let appSupport = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        return appSupport.appendingPathComponent("Any-Cursor/Plugins", isDirectory: true)
    }

    init() {
        reloadEngine()
    }

    static func locateBundledEngineDirectory() -> URL {
        if let resURL = Bundle.main.resourceURL {
            let bundled = resURL.appendingPathComponent("Engine", isDirectory: true)
            if FileManager.default.fileExists(atPath: bundled.appendingPathComponent("pose.js").path) {
                return bundled
            }
        }
        // Fallback for `swift run` during local development
        let cwd = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
        let devPath = cwd.appendingPathComponent("Resources/Engine", isDirectory: true)
        if FileManager.default.fileExists(atPath: devPath.appendingPathComponent("pose.js").path) {
            return devPath
        }
        let execDir = URL(fileURLWithPath: CommandLine.arguments[0]).deletingLastPathComponent()
        let siblingRes = execDir.appendingPathComponent("../Resources/Engine", isDirectory: true).standardized
        return siblingRes
    }

    func ensurePluginsDirectoryWithTemplates() -> URL {
        let dir = Self.userPluginsDirectory
        let fm = FileManager.default
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)

        let engineDir = Self.locateBundledEngineDirectory()
        let animalTplDst = dir.appendingPathComponent("_template_animal.js")
        if !fm.fileExists(atPath: animalTplDst.path) {
            try? fm.copyItem(
                at: engineDir.appendingPathComponent("animals/_template.js"),
                to: animalTplDst
            )
        }
        let cursorTplDst = dir.appendingPathComponent("_template_cursor.js")
        if !fm.fileExists(atPath: cursorTplDst.path) {
            try? fm.copyItem(
                at: engineDir.appendingPathComponent("cursors/_template.js"),
                to: cursorTplDst
            )
        }
        return dir
    }

    func reloadEngine() {
        let ctx = JSContext()!
        ctx.exceptionHandler = { _, exception in
            if let exc = exception {
                NSLog("[Any-Cursor JS] %@", exc.toString() ?? "Unknown JS error")
            }
        }

        let engineDir = Self.locateBundledEngineDirectory()
        let coreScripts = [
            "pose.js",
            "rig.js",
            "clips.js",
            "animals/ragdoll.js",
            "animals/cat.js",
            "animals/dog.js",
            "animals/hamster.js",
            "animals/rabbit.js",
            "controller.js",
            "cursors/cursors.js"
        ]

        for rel in coreScripts {
            let url = engineDir.appendingPathComponent(rel)
            if let source = try? String(contentsOf: url, encoding: .utf8) {
                ctx.evaluateScript(source, withSourceURL: url)
            } else {
                NSLog("[Any-Cursor] Missing core engine script: %@", url.path)
            }
        }

        // Load any user-dropped `.js` extension plugins (animals, animations, cursor styles)
        let pluginsDir = Self.userPluginsDirectory
        if let items = try? FileManager.default.contentsOfDirectory(
            at: pluginsDir,
            includingPropertiesForKeys: nil,
            options: [.skipsHiddenFiles]
        ) {
            let jsPlugins = items
                .filter { $0.pathExtension.lowercased() == "js" && !$0.lastPathComponent.hasPrefix("_") }
                .sorted { $0.lastPathComponent < $1.lastPathComponent }
            for pluginURL in jsPlugins {
                if let source = try? String(contentsOf: pluginURL, encoding: .utf8) {
                    ctx.evaluateScript(source, withSourceURL: pluginURL)
                }
            }
        }

        // Finally load HostBridge coordinator
        let bridgeURL = engineDir.appendingPathComponent("bridge.js")
        if let bridgeSource = try? String(contentsOf: bridgeURL, encoding: .utf8) {
            ctx.evaluateScript(bridgeSource, withSourceURL: bridgeURL)
        }

        self.context = ctx
        self.hostBridge = ctx.objectForKeyedSubscript("HostBridge")
    }

    func fetchCoats() -> [CoatOption] {
        guard let arr = hostBridge.invokeMethod("getCoats", withArguments: [])?.toArray() as? [[String: Any]] else {
            return []
        }
        return arr.compactMap { dict in
            guard let id = dict["id"] as? String,
                  let label = dict["label"] as? String else { return nil }
            let animal = (dict["animal"] as? String) ?? "cat"
            let fur = (dict["fur"] as? String) ?? "#050505"
            return CoatOption(id: id, label: label, animal: animal, furHex: fur)
        }
    }

    func fetchCursorStyles() -> [CursorStyleOption] {
        guard let arr = hostBridge.invokeMethod("getCursorStyles", withArguments: [])?.toArray() as? [[String: Any]] else {
            return []
        }
        return arr.compactMap { dict in
            guard let id = dict["id"] as? String,
                  let label = dict["label"] as? String else { return nil }
            let needsOverlay = (dict["needsOverlay"] as? Bool) ?? false
            return CursorStyleOption(id: id, label: label, needsOverlay: needsOverlay)
        }
    }

    func fetchClips() -> [ClipOption] {
        guard let arr = hostBridge.invokeMethod("getClips", withArguments: [])?.toArray() as? [[String: Any]] else {
            return []
        }
        return arr.compactMap { dict in
            guard let id = dict["id"] as? String,
                  let label = dict["label"] as? String else { return nil }
            return ClipOption(id: id, label: label)
        }
    }

    func applyPreferences(_ prefs: Preferences) {
        _ = hostBridge.invokeMethod("setCoat", withArguments: [prefs.selectedCoat])
        _ = hostBridge.invokeMethod("setBaseScale", withArguments: [prefs.companionScale])
        _ = hostBridge.invokeMethod("setCursorStyle", withArguments: [prefs.cursorStyle])
        _ = hostBridge.invokeMethod("setCursorScale", withArguments: [prefs.cursorScale])
        _ = hostBridge.invokeMethod("setReducedMotion", withArguments: [prefs.reducedMotion])
    }

    func setDesktopBounds(minX: Double, minY: Double, maxX: Double, maxY: Double) {
        _ = hostBridge.invokeMethod("setDesktopBounds", withArguments: [minX, minY, maxX, maxY])
    }

    func setActiveScreenBounds(left: Double, top: Double, width: Double, height: Double) {
        _ = hostBridge.invokeMethod("setActiveScreenBounds", withArguments: [left, top, width, height])
    }

    func startScreenScene() {
        _ = hostBridge.invokeMethod("startScreenScene", withArguments: [])
    }

    func dismissScreenScene() {
        _ = hostBridge.invokeMethod("dismissScreenScene", withArguments: [])
    }

    func isScreenSceneActive() -> Bool {
        hostBridge.invokeMethod("isScreenSceneActive", withArguments: [])?.toBool() ?? false
    }

    func pointerMove(x: Double, y: Double, nowMs: Double) {
        _ = hostBridge.invokeMethod("pointerMove", withArguments: [x, y, nowMs])
    }

    func mouseDown(side: String, x: Double, y: Double, nowMs: Double, clickCount: Int = 1) {
        _ = hostBridge.invokeMethod("mouseDown", withArguments: [side, x, y, nowMs, clickCount])
    }

    func dragStart(x: Double, y: Double, nowMs: Double) {
        _ = hostBridge.invokeMethod("dragStart", withArguments: [x, y, nowMs])
    }

    func dragEnd() {
        _ = hostBridge.invokeMethod("dragEnd", withArguments: [])
    }

    func scroll(dx: Double, dy: Double, nowMs: Double) {
        _ = hostBridge.invokeMethod("scroll", withArguments: [dx, dy, nowMs])
    }

    func onKeystrokes(count: Int, nowMs: Double) {
        _ = hostBridge.invokeMethod("onKeystrokes", withArguments: [count, nowMs])
    }

    func triggerAction(_ clipName: String) {
        _ = hostBridge.invokeMethod("triggerAction", withArguments: [clipName])
    }

    func stepFrame(dtSec: Double, nowMs: Double) -> EngineFrameResult? {
        guard let res = hostBridge.invokeMethod("stepFrame", withArguments: [dtSec, nowMs]),
              !res.isUndefined, !res.isNull else {
            return nil
        }

        let companionCmdLen = Int(res.forProperty("companionCmdLen").toInt32())
        let cursorCmdLen = Int(res.forProperty("cursorCmdLen").toInt32())
        let cursorNeedsOverlay = res.forProperty("cursorNeedsOverlay").toBool()

        let compPtr = typedArrayPointer(forProperty: "companionBuffer", minElements: companionCmdLen)
        let curPtr = cursorNeedsOverlay
            ? typedArrayPointer(forProperty: "cursorBuffer", minElements: cursorCmdLen)
            : nil

        return EngineFrameResult(
            catX: res.forProperty("catX").toDouble(),
            catY: res.forProperty("catY").toDouble(),
            winLeft: res.forProperty("winLeft").toDouble(),
            winTop: res.forProperty("winTop").toDouble(),
            winWidth: res.forProperty("winWidth").toDouble(),
            winHeight: res.forProperty("winHeight").toDouble(),
            anchorX: res.forProperty("anchorX").toDouble(),
            anchorY: res.forProperty("anchorY").toDouble(),
            state: res.forProperty("state").toString() ?? "idle",
            away: res.forProperty("away").toDouble(),
            isScreenScene: res.forProperty("isScreenScene").toBool(),
            elevateScreenScene: res.forProperty("elevateScreenScene").toBool(),
            companionBufferPtr: compPtr,
            companionCmdLen: companionCmdLen,
            cursorNeedsOverlay: cursorNeedsOverlay,
            cursorWinLeft: res.forProperty("cursorWinLeft").toDouble(),
            cursorWinTop: res.forProperty("cursorWinTop").toDouble(),
            cursorWinWidth: res.forProperty("cursorWinWidth").toDouble(),
            cursorWinHeight: res.forProperty("cursorWinHeight").toDouble(),
            cursorWinSize: res.forProperty("cursorWinSize").toDouble(),
            cursorX: res.forProperty("cursorX").toDouble(),
            cursorY: res.forProperty("cursorY").toDouble(),
            cursorBufferPtr: curPtr,
            cursorCmdLen: cursorCmdLen
        )
    }

    func renderPreview(
        coatId: String,
        clipName: String,
        normTime: Double,
        width: Double,
        height: Double,
        scale: Double,
        yaw: Double = -.pi / 4
    ) -> (UnsafePointer<Double>?, Int) {
        guard let lenVal = hostBridge.invokeMethod(
            "renderPreview",
            withArguments: [coatId, clipName, normTime, width, height, scale, yaw]
        ) else {
            return (nil, 0)
        }
        let count = Int(lenVal.toInt32())
        let ptr = typedArrayPointer(forProperty: "previewBuffer", minElements: count)
        return (ptr, count)
    }

    private func typedArrayPointer(forProperty prop: String, minElements: Int) -> UnsafePointer<Double>? {
        guard minElements > 0,
              let jsVal = hostBridge.forProperty(prop),
              let globalCtx = context.jsGlobalContextRef,
              let valRef = jsVal.jsValueRef,
              JSValueIsObject(globalCtx, valRef),
              let objRef = JSValueToObject(globalCtx, valRef, nil) else {
            return nil
        }
        let byteLen = JSObjectGetTypedArrayByteLength(globalCtx, objRef, nil)
        guard byteLen >= minElements * MemoryLayout<Double>.stride,
              let rawPtr = JSObjectGetTypedArrayBytesPtr(globalCtx, objRef, nil) else {
            return nil
        }
        return UnsafePointer(rawPtr.assumingMemoryBound(to: Double.self))
    }
}
