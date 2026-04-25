#!/bin/zsh

set -euo pipefail

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
RESOURCES_DIR="$ROOT_DIR/resources"
SOURCE_SVG="$RESOURCES_DIR/app-icon.svg"
ICONSET_DIR="$RESOURCES_DIR/app-icon.iconset"
OUTPUT_ICNS="$RESOURCES_DIR/app-icon.icns"
TMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/translatebar-icon.XXXXXX")
MASTER_PNG="$TMP_DIR/app-icon-1024.png"

cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

if [[ ! -f "$SOURCE_SVG" ]]; then
  echo "Missing source icon: $SOURCE_SVG" >&2
  exit 1
fi

rm -rf "$ICONSET_DIR"
mkdir -p "$ICONSET_DIR"

qlmanage -t -s 1024 -o "$TMP_DIR" "$SOURCE_SVG" >/dev/null 2>&1
mv "$TMP_DIR/app-icon.svg.png" "$MASTER_PNG"

sizes=(16 32 128 256 512)
for size in "${sizes[@]}"; do
  sips -z "$size" "$size" "$MASTER_PNG" --out "$ICONSET_DIR/icon_${size}x${size}.png" >/dev/null
  retina_size=$((size * 2))
  sips -z "$retina_size" "$retina_size" "$MASTER_PNG" --out "$ICONSET_DIR/icon_${size}x${size}@2x.png" >/dev/null
done

iconutil --convert icns --output "$OUTPUT_ICNS" "$ICONSET_DIR"
echo "Created $OUTPUT_ICNS"
