#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

APP_NAME="Any-Cursor"
EXEC_NAME="AnyCursor"
VERSION="1.2.1"
BUNDLE_DIR="$ROOT_DIR/dist/${APP_NAME}.app"
CONTENTS_DIR="$BUNDLE_DIR/Contents"
MACOS_DIR="$CONTENTS_DIR/MacOS"
RES_DIR="$CONTENTS_DIR/Resources"
DMG_PATH="$ROOT_DIR/dist/${APP_NAME}-${VERSION}.dmg"
DMG_LATEST_PATH="$ROOT_DIR/dist/${APP_NAME}.dmg"

echo "==> [1/4] Building Universal (arm64 + x86_64) native Swift binary (release)..."
UNIV_DIR="$ROOT_DIR/.build/universal"
mkdir -p "$UNIV_DIR"
if swiftc -O -target arm64-apple-macosx13.0 Sources/AnyCursor/*.swift -o "$UNIV_DIR/${EXEC_NAME}-arm64" && \
   swiftc -O -target x86_64-apple-macosx13.0 Sources/AnyCursor/*.swift -o "$UNIV_DIR/${EXEC_NAME}-x86_64" && \
   lipo -create "$UNIV_DIR/${EXEC_NAME}-arm64" "$UNIV_DIR/${EXEC_NAME}-x86_64" -output "$UNIV_DIR/${EXEC_NAME}"; then
    BIN_SRC="$UNIV_DIR/${EXEC_NAME}"
else
    echo "    (Falling back to host-arch swift build)"
    swift build -c release
    BIN_SRC="$ROOT_DIR/.build/release/${EXEC_NAME}"
fi

echo "==> [2/4] Assembling ${APP_NAME}.app bundle..."
rm -rf "$BUNDLE_DIR"
mkdir -p "$MACOS_DIR" "$RES_DIR"

cp "$ROOT_DIR/Resources/Info.plist" "$CONTENTS_DIR/Info.plist"
cp "$BIN_SRC" "$MACOS_DIR/${EXEC_NAME}"
strip -x "$MACOS_DIR/${EXEC_NAME}"
chmod +x "$MACOS_DIR/${EXEC_NAME}"

cp -R "$ROOT_DIR/Resources/Engine" "$RES_DIR/Engine"

echo "==> [3/4] Generating high-DPI AppIcon.icns and signing bundle..."
swift "$ROOT_DIR/Scripts/generate_icon.swift" "$RES_DIR/AppIcon.icns"
codesign --force --deep --entitlements "$ROOT_DIR/Resources/AnyCursor.entitlements" --sign - "$BUNDLE_DIR"

APP_SIZE="$(du -sh "$BUNDLE_DIR" | awk '{print $1}')"
BIN_SIZE="$(ls -lh "$MACOS_DIR/${EXEC_NAME}" | awk '{print $5}')"
echo "    Built: $BUNDLE_DIR (Total bundle: $APP_SIZE, Native binary: $BIN_SIZE)"

if [[ "${BUILD_DMG:-0}" == "1" ]]; then
    echo "==> [4/4] Packaging drag-and-drop installer DMG..."
    STAGE_DIR="$(mktemp -d)"
    cp -R "$BUNDLE_DIR" "$STAGE_DIR/${APP_NAME}.app"
    ln -s /Applications "$STAGE_DIR/Applications"
    rm -f "$DMG_PATH" "$DMG_LATEST_PATH"
    hdiutil create -volname "${APP_NAME}" -srcfolder "$STAGE_DIR" -ov -format UDZO "$DMG_PATH" >/dev/null
    cp "$DMG_PATH" "$DMG_LATEST_PATH"
    rm -rf "$STAGE_DIR"
    DMG_SIZE="$(ls -lh "$DMG_PATH" | awk '{print $5}')"
    echo "    Created DMG: $DMG_PATH ($DMG_SIZE) and $DMG_LATEST_PATH"
fi
