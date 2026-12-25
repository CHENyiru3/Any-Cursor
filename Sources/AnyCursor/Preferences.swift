// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import Foundation
import ServiceManagement

struct CoatOption: Identifiable, Equatable {
    let id: String
    let label: String
    let animal: String
    let furHex: String
}

struct CursorStyleOption: Identifiable, Equatable {
    let id: String
    let label: String
    let needsOverlay: Bool
}

struct ClipOption: Identifiable, Equatable {
    let id: String
    let label: String
}

final class Preferences: ObservableObject {
    static let shared = Preferences()

    private let defaults = UserDefaults.standard

    private enum Keys {
        static let isEnabled = "anycursor.isEnabled"
        static let selectedCoat = "anycursor.selectedCoat"
        static let companionScale = "anycursor.companionScale"
        static let cursorStyle = "anycursor.cursorStyle"
        static let cursorScale = "anycursor.cursorScale"
        static let reducedMotion = "anycursor.reducedMotion"
        static let screenSceneEnabled = "anycursor.screenSceneEnabled"
        static let screenSceneDelaySeconds = "anycursor.screenSceneDelaySeconds"
        static let pauseSceneDuringVideo = "anycursor.pauseSceneDuringVideo"
        static let hasLaunchedBefore = "anycursor.hasLaunchedBefore"
    }

    @Published var isEnabled: Bool {
        didSet {
            defaults.set(isEnabled, forKey: Keys.isEnabled)
            onChanged?()
        }
    }

    @Published var selectedCoat: String {
        didSet {
            defaults.set(selectedCoat, forKey: Keys.selectedCoat)
            onChanged?()
        }
    }

    /// Default 0.62 gives a compact, unobtrusive companion alongside the real macOS arrow cursor.
    @Published var companionScale: Double {
        didSet {
            let clamped = min(1.30, max(0.35, companionScale))
            if clamped != companionScale {
                companionScale = clamped
                return
            }
            defaults.set(companionScale, forKey: Keys.companionScale)
            onChanged?()
        }
    }

    /// Independent mouse cursor customization: "arrow" (default Mac cursor), "laser", "furball", "feather", or custom plugin IDs.
    @Published var cursorStyle: String {
        didSet {
            defaults.set(cursorStyle, forKey: Keys.cursorStyle)
            onChanged?()
        }
    }

    @Published var cursorScale: Double {
        didSet {
            let clamped = min(1.80, max(0.60, cursorScale))
            if clamped != cursorScale {
                cursorScale = clamped
                return
            }
            defaults.set(cursorScale, forKey: Keys.cursorScale)
            onChanged?()
        }
    }

    @Published var reducedMotion: Bool {
        didSet {
            defaults.set(reducedMotion, forKey: Keys.reducedMotion)
            onChanged?()
        }
    }

    /// Automatically blooms the sleeping pet into a full-screen virtual-ball play scene when away from the Mac.
    @Published var screenSceneEnabled: Bool {
        didSet {
            defaults.set(screenSceneEnabled, forKey: Keys.screenSceneEnabled)
            onChanged?()
        }
    }

    /// Idle duration in seconds before the Screen Protection Scene starts (default 120s = 2 minutes).
    @Published var screenSceneDelaySeconds: Double {
        didSet {
            let clamped = min(1800.0, max(15.0, screenSceneDelaySeconds))
            if clamped != screenSceneDelaySeconds {
                screenSceneDelaySeconds = clamped
                return
            }
            defaults.set(screenSceneDelaySeconds, forKey: Keys.screenSceneDelaySeconds)
            onChanged?()
        }
    }

    /// Suppresses the full-screen scene while watching videos so the companion simply sleeps peacefully.
    @Published var pauseSceneDuringVideo: Bool {
        didSet {
            defaults.set(pauseSceneDuringVideo, forKey: Keys.pauseSceneDuringVideo)
            onChanged?()
        }
    }

    @Published var availableCoats: [CoatOption] = []
    @Published var availableCursorStyles: [CursorStyleOption] = []
    @Published var availableClips: [ClipOption] = []
    @Published var currentStateLabel: String = "idle"

    var onChanged: (() -> Void)?

    var isFirstLaunch: Bool {
        let seen = defaults.bool(forKey: Keys.hasLaunchedBefore)
        if !seen {
            defaults.set(true, forKey: Keys.hasLaunchedBefore)
        }
        return !seen
    }

    var launchAtLogin: Bool {
        get {
            SMAppService.mainApp.status == .enabled
        }
        set {
            objectWillChange.send()
            do {
                if newValue {
                    try SMAppService.mainApp.register()
                } else {
                    try SMAppService.mainApp.unregister()
                }
            } catch {
                // Ignore registration errors when running unpacked outside /Applications
            }
        }
    }

    private init() {
        if defaults.object(forKey: Keys.isEnabled) == nil {
            defaults.set(true, forKey: Keys.isEnabled)
        }
        self.isEnabled = defaults.bool(forKey: Keys.isEnabled)
        self.selectedCoat = defaults.string(forKey: Keys.selectedCoat) ?? "black"
        let savedScale = defaults.double(forKey: Keys.companionScale)
        self.companionScale = savedScale > 0 ? savedScale : 0.62
        self.cursorStyle = defaults.string(forKey: Keys.cursorStyle) ?? "arrow"
        let savedCursorScale = defaults.double(forKey: Keys.cursorScale)
        self.cursorScale = savedCursorScale > 0 ? savedCursorScale : 1.0
        self.reducedMotion = defaults.bool(forKey: Keys.reducedMotion)
        if defaults.object(forKey: Keys.screenSceneEnabled) == nil {
            defaults.set(true, forKey: Keys.screenSceneEnabled)
        }
        self.screenSceneEnabled = defaults.bool(forKey: Keys.screenSceneEnabled)
        let savedDelay = defaults.double(forKey: Keys.screenSceneDelaySeconds)
        self.screenSceneDelaySeconds = savedDelay >= 15.0 ? savedDelay : 120.0
        if defaults.object(forKey: Keys.pauseSceneDuringVideo) == nil {
            defaults.set(true, forKey: Keys.pauseSceneDuringVideo)
        }
        self.pauseSceneDuringVideo = defaults.bool(forKey: Keys.pauseSceneDuringVideo)
    }
}
