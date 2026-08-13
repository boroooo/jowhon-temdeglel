#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_NAME="Jowhon Temdeglel"
BUNDLE_ID="com.local.jowhon-temdeglel"
BUILD_DIR="$ROOT_DIR/build"
APP_DIR="$BUILD_DIR/$APP_NAME.app"
CONTENTS_DIR="$APP_DIR/Contents"
MACOS_DIR="$CONTENTS_DIR/MacOS"
RESOURCES_DIR="$CONTENTS_DIR/Resources"
WWW_DIR="$RESOURCES_DIR/www"
STAGE_DIR="$BUILD_DIR/dmg-stage"
DMG_PATH="$BUILD_DIR/$APP_NAME.dmg"
ICONSET_DIR="$BUILD_DIR/JowhonTemdeglel.iconset"
ICON_PATH="$RESOURCES_DIR/JowhonTemdeglel.icns"

rm -rf "$APP_DIR" "$STAGE_DIR" "$ICONSET_DIR"
mkdir -p "$MACOS_DIR" "$WWW_DIR" "$STAGE_DIR"

mkdir -p "$ICONSET_DIR"
sips -z 16 16 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_16x16.png" >/dev/null
sips -z 32 32 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_16x16@2x.png" >/dev/null
sips -z 32 32 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_32x32.png" >/dev/null
sips -z 64 64 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_32x32@2x.png" >/dev/null
sips -z 128 128 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_128x128.png" >/dev/null
sips -z 256 256 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_128x128@2x.png" >/dev/null
sips -z 256 256 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_256x256.png" >/dev/null
sips -z 512 512 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_256x256@2x.png" >/dev/null
sips -z 512 512 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_512x512.png" >/dev/null
sips -z 1024 1024 "$ROOT_DIR/assets/app-icon-source.png" --out "$ICONSET_DIR/icon_512x512@2x.png" >/dev/null
iconutil -c icns "$ICONSET_DIR" -o "$ICON_PATH"

swiftc \
  "$ROOT_DIR/macos/MongolianNoteApp.swift" \
  -target arm64-apple-macos13 \
  -framework Cocoa \
  -framework WebKit \
  -o "$MACOS_DIR/JowhonTemdeglel"

cat > "$CONTENTS_DIR/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh_CN</string>
  <key>CFBundleDisplayName</key>
  <string>Jowhon Temdeglel</string>
  <key>CFBundleExecutable</key>
  <string>JowhonTemdeglel</string>
  <key>CFBundleIdentifier</key>
  <string>$BUNDLE_ID</string>
  <key>CFBundleIconFile</key>
  <string>JowhonTemdeglel</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>$APP_NAME</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>0.1.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>LSMinimumSystemVersion</key>
  <string>13.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
PLIST

ditto "$ROOT_DIR/index.html" "$WWW_DIR/index.html"
ditto "$ROOT_DIR/styles.css" "$WWW_DIR/styles.css"
ditto "$ROOT_DIR/app.js" "$WWW_DIR/app.js"
mkdir -p "$WWW_DIR/assets"
ditto "$ROOT_DIR/assets/app-icon-source.png" "$WWW_DIR/assets/app-icon-source.png"
ditto "$ROOT_DIR/assets/logo-new.png" "$WWW_DIR/assets/logo-new.png"
ditto "$ROOT_DIR/fonts" "$WWW_DIR/fonts"

chmod +x "$MACOS_DIR/JowhonTemdeglel"

if command -v xattr >/dev/null 2>&1; then
  xattr -cr "$APP_DIR"
fi

if command -v codesign >/dev/null 2>&1; then
  codesign --force --deep --sign - "$APP_DIR" >/dev/null
fi

ditto "$APP_DIR" "$STAGE_DIR/$APP_NAME.app"
ln -sfn /Applications "$STAGE_DIR/Applications"

hdiutil create \
  -volname "$APP_NAME" \
  -srcfolder "$STAGE_DIR" \
  -ov \
  -format UDZO \
  "$DMG_PATH"

echo "App: $APP_DIR"
echo "DMG: $DMG_PATH"
