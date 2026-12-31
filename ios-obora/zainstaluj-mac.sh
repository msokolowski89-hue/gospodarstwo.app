#!/bin/bash
# Buduje aplikację Obora i wgrywa ją na iPhone'a podłączonego kablem.
# Użycie: ./zainstaluj-mac.sh symulator | ./zainstaluj-mac.sh iphone ID_TELEFONU ID_ZESPOLU
# ID telefonu: xcrun devicectl list devices. ID zespołu: Xcode, konto Apple (Personal Team).
set -euo pipefail
cd "$(dirname "$0")/ios/App"
G=App/GoogleService-Info.plist; I=App/Info.plist; PB=/usr/libexec/PlistBuddy
[ -f "$G" ] || { echo "Brak pliku ios-obora/ios/App/$G (Firebase, ustawienia projektu, Obora iPhone)."; exit 1; }
[ "$($PB -c 'Print :BUNDLE_ID' "$G")" = io.github.msokolowski89hue.obora ] || { echo "To plik innej aplikacji."; exit 1; }
if ! $PB -c 'Print :CFBundleURLTypes' "$I" >/dev/null 2>&1; then
  $PB -c 'Add :CFBundleURLTypes array' -c 'Add :CFBundleURLTypes:0 dict' \
      -c 'Add :CFBundleURLTypes:0:CFBundleURLSchemes array' \
      -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string $($PB -c 'Print :REVERSED_CLIENT_ID' "$G")" "$I"
fi
export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
B=(xcodebuild -project App.xcodeproj -scheme App -configuration Release -derivedDataPath ../../build -quiet)
case "${1:-}" in
  symulator) "${B[@]}" -destination 'generic/platform=iOS Simulator' build
    echo "Gotowe: ios-obora/build/Build/Products/Release-iphonesimulator/App.app" ;;
  iphone) "${B[@]}" -destination "id=$2" -allowProvisioningUpdates -allowProvisioningDeviceRegistration DEVELOPMENT_TEAM="$3" CODE_SIGN_STYLE=Automatic build
    xcrun devicectl device install app --device "$2" ../../build/Build/Products/Release-iphoneos/App.app
    echo "Wgrane. Aplikacja działa 7 dni, potem trzeba uruchomić to polecenie ponownie." ;;
  *) sed -n 2,5p ../../zainstaluj-mac.sh; exit 1 ;;
esac
