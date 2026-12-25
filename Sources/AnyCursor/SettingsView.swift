// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
import SwiftUI
import AppKit

struct LivePreviewRepresentable: NSViewRepresentable {
    let bridge: JSEngineBridge
    let coatId: String
    let clipName: String

    func makeCoordinator() -> Coordinator {
        Coordinator(bridge: bridge)
    }

    func makeNSView(context: Context) -> CanvasReplayView {
        let view = CanvasReplayView(frame: NSRect(x: 0, y: 0, width: 180, height: 150))
        context.coordinator.attach(view: view)
        return view
    }

    func updateNSView(_ nsView: CanvasReplayView, context: Context) {
        context.coordinator.coatId = coatId
        context.coordinator.clipName = clipName
    }

    static func dismantleNSView(_ nsView: CanvasReplayView, coordinator: Coordinator) {
        coordinator.stop()
    }

    final class Coordinator {
        let bridge: JSEngineBridge
        weak var view: CanvasReplayView?
        var coatId: String = "black"
        var clipName: String = "walk"
        private var timer: Timer?
        private var phase: Double = 0

        init(bridge: JSEngineBridge) {
            self.bridge = bridge
        }

        func attach(view: CanvasReplayView) {
            self.view = view
            timer?.invalidate()
            timer = Timer.scheduledTimer(withTimeInterval: 1.0 / 24.0, repeats: true) { [weak self] _ in
                self?.tick()
            }
            timer?.tolerance = 0.008
        }

        func stop() {
            timer?.invalidate()
            timer = nil
        }

        private func tick() {
            guard let view = view, let win = view.window, win.isVisible, !win.isMiniaturized else { return }
            phase = (phase + (1.0 / 24.0) * 0.72).truncatingRemainder(dividingBy: 1.0)
            let w = max(120.0, Double(view.bounds.width))
            let h = max(120.0, Double(view.bounds.height))
            let (ptr, len) = bridge.renderPreview(
                coatId: coatId,
                clipName: clipName,
                normTime: phase,
                width: w,
                height: h,
                scale: 0.92
            )
            view.updateCommands(from: ptr, count: len)
        }
    }
}

struct SettingsView: View {
    @ObservedObject var prefs: Preferences
    let bridge: JSEngineBridge
    let onTriggerClip: (String) -> Void
    let onOpenPlugins: () -> Void
    let onReloadPlugins: () -> Void

    @State private var previewClip: String = "walk"
    @State private var launchAtLoginState: Bool = Preferences.shared.launchAtLogin

    private let quickReactions: [(id: String, title: String, icon: String)] = [
        ("typing", "Typing Wand", "keyboard"),
        ("pawLeft", "Left Swat", "hand.tap"),
        ("pawBoth", "Double Pounce", "hands.clap"),
        ("purr360", "Happy Spin", "sparkles"),
        ("spinFall", "Dizzy Tumble", "tornado"),
        ("roll", "Barrel Roll", "arrow.triangle.2.circlepath"),
        ("stretch", "Big Stretch", "arrow.up.left.and.arrow.down.right"),
        ("sleep", "Curl & Nap", "moon.zzz")
    ]

    var body: some View {
        VStack(spacing: 0) {
            // Top hero preview + status bar
            HStack(spacing: 16) {
                ZStack(alignment: .bottomTrailing) {
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .fill(Color(nsColor: .underPageBackgroundColor).opacity(0.65))
                        .overlay(
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .stroke(Color.primary.opacity(0.08), lineWidth: 1)
                        )

                    LivePreviewRepresentable(
                        bridge: bridge,
                        coatId: prefs.selectedCoat,
                        clipName: previewClip
                    )
                    .frame(width: 170, height: 136)

                    Text(prefs.currentStateLabel)
                        .font(.system(size: 10, weight: .semibold, design: .monospaced))
                        .padding(.horizontal, 7)
                        .padding(.vertical, 3)
                        .background(.ultraThinMaterial, in: Capsule())
                        .padding(8)
                }
                .frame(width: 170, height: 136)

                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        Text("Any-Cursor")
                            .font(.system(size: 20, weight: .bold))
                        Spacer()
                        Toggle("Active", isOn: $prefs.isEnabled)
                            .toggleStyle(.switch)
                    }

                    Text("Quiet, tiny desktop companion that follows and reacts to your native Mac cursor without sound effects.")
                        .font(.system(size: 12))
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)

                    HStack(spacing: 6) {
                        Text("Preview clip:")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(.secondary)
                        Picker("", selection: $previewClip) {
                            ForEach(prefs.availableClips) { clip in
                                Text(clip.label).tag(clip.id)
                            }
                        }
                        .labelsHidden()
                        .controlSize(.small)
                        .frame(maxWidth: 150)
                    }
                }
            }
            .padding(18)

            Divider()

            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    // 1. Companion Animal & Size
                    GroupBox {
                        VStack(alignment: .leading, spacing: 12) {
                            HStack {
                                Label("Companion Animal & Coat", systemImage: "pawprint.fill")
                                    .font(.system(size: 13, weight: .semibold))
                                Spacer()
                                Picker("", selection: $prefs.selectedCoat) {
                                    ForEach(prefs.availableCoats) { coat in
                                        Text(coat.label).tag(coat.id)
                                    }
                                }
                                .labelsHidden()
                                .frame(width: 200)
                            }

                            Divider()

                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    Text("Companion Size")
                                        .font(.system(size: 12, weight: .medium))
                                    Spacer()
                                    ForEach([
                                        ("Tiny", 0.45),
                                        ("Small", 0.62),
                                        ("Medium", 0.80),
                                        ("Large", 1.00)
                                    ], id: \.0) { label, val in
                                        Button(label) {
                                            prefs.companionScale = val
                                        }
                                        .buttonStyle(.bordered)
                                        .controlSize(.mini)
                                        .tint(abs(prefs.companionScale - val) < 0.04 ? .accentColor : nil)
                                    }
                                    Text(String(format: "%.2fx", prefs.companionScale))
                                        .font(.system(size: 11, design: .monospaced))
                                        .foregroundStyle(.secondary)
                                        .frame(width: 42, alignment: .trailing)
                                }
                                Slider(value: $prefs.companionScale, in: 0.38...1.20, step: 0.02)
                            }
                        }
                        .padding(6)
                    }

                    // 2. Separate Mouse Cursor Customization
                    GroupBox {
                        VStack(alignment: .leading, spacing: 12) {
                            HStack {
                                Label("Mouse Cursor Customization", systemImage: "cursorarrow.rays")
                                    .font(.system(size: 13, weight: .semibold))
                                Spacer()
                                Text("Native Mac cursor always stays active")
                                    .font(.system(size: 11))
                                    .foregroundStyle(.secondary)
                            }

                            HStack(spacing: 8) {
                                ForEach(prefs.availableCursorStyles) { style in
                                    Button {
                                        prefs.cursorStyle = style.id
                                    } label: {
                                        HStack(spacing: 5) {
                                            Image(systemName: iconForCursorStyle(style.id))
                                                .font(.system(size: 11, weight: .semibold))
                                            Text(style.label)
                                                .font(.system(size: 12, weight: prefs.cursorStyle == style.id ? .semibold : .regular))
                                        }
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 6)
                                    }
                                    .buttonStyle(.borderedProminent)
                                    .tint(prefs.cursorStyle == style.id ? Color.accentColor : Color.secondary.opacity(0.18))
                                    .foregroundStyle(prefs.cursorStyle == style.id ? Color.white : Color.primary)
                                }
                            }

                            if prefs.availableCursorStyles.first(where: { $0.id == prefs.cursorStyle })?.needsOverlay == true {
                                HStack {
                                    Text("Cursor Toy Scale")
                                        .font(.system(size: 12, weight: .medium))
                                    Slider(value: $prefs.cursorScale, in: 0.65...1.65, step: 0.05)
                                    Text(String(format: "%.2fx", prefs.cursorScale))
                                        .font(.system(size: 11, design: .monospaced))
                                        .foregroundStyle(.secondary)
                                        .frame(width: 42, alignment: .trailing)
                                }
                            }
                        }
                        .padding(6)
                    }

                    // 3. Test Reactions
                    GroupBox {
                        VStack(alignment: .leading, spacing: 10) {
                            VStack(alignment: .leading, spacing: 3) {
                                Label("Test Silent Reactions", systemImage: "wand.and.stars")
                                    .font(.system(size: 13, weight: .semibold))
                                Text("Type on keyboard → Wand Play at typing pace • Double-click → Double Pounce • Fast shake → 50/50 Spin or Dizzy • Drag → Stretch • Scroll → Roll")
                                    .font(.system(size: 10.5))
                                    .foregroundStyle(.secondary)
                                    .fixedSize(horizontal: false, vertical: true)
                            }

                            LazyVGrid(columns: [GridItem(.adaptive(minimum: 112), spacing: 8)], spacing: 8) {
                                ForEach(quickReactions, id: \.id) { item in
                                    Button {
                                        previewClip = item.id
                                        onTriggerClip(item.id)
                                    } label: {
                                        HStack(spacing: 5) {
                                            Image(systemName: item.icon)
                                                .font(.system(size: 11))
                                            Text(item.title)
                                                .font(.system(size: 11, weight: .medium))
                                                .lineLimit(1)
                                        }
                                        .frame(maxWidth: .infinity)
                                    }
                                    .buttonStyle(.bordered)
                                    .controlSize(.small)
                                }
                            }
                        }
                        .padding(6)
                    }

                    // 4. Away Screen Protection Scene (Giant Pet + Virtual Ball)
                    GroupBox {
                        VStack(alignment: .leading, spacing: 10) {
                            HStack {
                                Label("Away Screen Protection Scene", systemImage: "sparkles.tv")
                                    .font(.system(size: 13, weight: .semibold))
                                Spacer()
                                Toggle("Auto-Start When Idle", isOn: $prefs.screenSceneEnabled)
                                    .toggleStyle(.switch)
                                    .controlSize(.small)
                            }

                            Text("When away, your sleeping pet wakes up, trots to the center, blooms giant to fill the screen, and plays with a virtual yarn ball — then does a giant happy spin, shrinks, and sprints back to your cursor when you return.")
                                .font(.system(size: 11))
                                .foregroundStyle(.secondary)
                                .fixedSize(horizontal: false, vertical: true)

                            HStack(spacing: 8) {
                                Text("Idle Delay:")
                                    .font(.system(size: 12, weight: .medium))
                                Picker("", selection: $prefs.screenSceneDelaySeconds) {
                                    Text("1 minute").tag(60.0)
                                    Text("2 minutes (Default)").tag(120.0)
                                    Text("5 minutes").tag(300.0)
                                    Text("10 minutes").tag(600.0)
                                }
                                .labelsHidden()
                                .controlSize(.small)
                                .frame(width: 155)
                                .disabled(!prefs.screenSceneEnabled)

                                Spacer()

                                Button {
                                    onTriggerClip("screenScene")
                                } label: {
                                    Label("Preview Scene Now", systemImage: "play.fill")
                                        .font(.system(size: 11, weight: .semibold))
                                }
                                .buttonStyle(.borderedProminent)
                                .controlSize(.small)
                            }

                            Toggle("Stay Quietly Asleep While Video Is Playing", isOn: $prefs.pauseSceneDuringVideo)
                                .font(.system(size: 11.5))
                                .disabled(!prefs.screenSceneEnabled)
                        }
                        .padding(6)
                    }

                    // 5. Preferences & Extensibility Plugins
                    GroupBox {
                        VStack(alignment: .leading, spacing: 10) {
                            HStack {
                                Toggle("Launch at Login", isOn: Binding(
                                    get: { launchAtLoginState },
                                    set: { val in
                                        launchAtLoginState = val
                                        prefs.launchAtLogin = val
                                    }
                                ))
                                Spacer()
                                Toggle("Reduced Motion", isOn: $prefs.reducedMotion)
                            }
                            .font(.system(size: 12))

                            Divider()

                            HStack {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text("Extend Animals, Animations & Cursors")
                                        .font(.system(size: 12, weight: .semibold))
                                    Text("Drop custom .js plugins into Application Support/Any-Cursor/Plugins")
                                        .font(.system(size: 11))
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                Button("Open Plugins Folder", action: onOpenPlugins)
                                    .controlSize(.small)
                                Button("Reload", action: onReloadPlugins)
                                    .controlSize(.small)
                            }
                        }
                        .padding(6)
                    }
                }
                .padding(18)
            }
        }
        .frame(width: 500, height: 658)
    }

    private func iconForCursorStyle(_ id: String) -> String {
        switch id {
        case "arrow": return "cursorarrow"
        case "laser": return "scope"
        case "furball": return "tennisball.fill"
        case "feather": return "leaf.fill"
        default: return "sparkles"
        }
    }
}
