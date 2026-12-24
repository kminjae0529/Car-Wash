#!/bin/bash
# 맥 상단바 앱을 빌드해 macos/build/CarBar.app으로 만든다. `--open`을 붙이면 바로 실행한다.
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v swiftc >/dev/null; then
  echo "Swift가 없습니다. 먼저 'xcode-select --install'로 명령어 라인 도구를 설치해 주세요." >&2
  exit 1
fi

APP=build/CarBar.app
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS"
swiftc -O -swift-version 5 -target "$(uname -m)-apple-macos12.0" \
  CarBar/main.swift -o "$APP/Contents/MacOS/CarBar"
cp CarBar/Info.plist "$APP/Contents/Info.plist"
codesign --force --sign - "$APP"
echo "완성: $(pwd)/$APP"

if [ "${1:-}" = "--open" ]; then
  # 예전에 켜 둔 앱이 있으면 새 앱으로 바꾼다
  pkill -x CarBar && sleep 1 || true
  open "$APP"
fi
