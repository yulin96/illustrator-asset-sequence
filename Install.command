#!/bin/bash
set -e

SOURCE_DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET_ROOT="$HOME/Library/Application Support/Adobe/CEP/extensions"
TARGET_DIR="$TARGET_ROOT/com.codex.assetsequencer"

if [ ! -f "$SOURCE_DIR/CSXS/manifest.xml" ]; then
    echo "安装包不完整：找不到 CSXS/manifest.xml。请先完整解压 ZIP。"
    read -r -p "按 Enter 关闭..."
    exit 1
fi

mkdir -p "$TARGET_DIR"
cp -R "$SOURCE_DIR/CSXS" "$TARGET_DIR/"
cp -R "$SOURCE_DIR/css" "$TARGET_DIR/"
cp -R "$SOURCE_DIR/js" "$TARGET_DIR/"
cp -R "$SOURCE_DIR/jsx" "$TARGET_DIR/"
cp "$SOURCE_DIR/index.html" "$TARGET_DIR/index.html"

for VERSION in 9 10 11 12 13; do
    defaults write "com.adobe.CSXS.$VERSION" PlayerDebugMode 1
done

echo ""
echo "安装完成。请完全退出并重新打开 Illustrator。"
echo "然后打开：窗口 > 扩展功能（旧版） > 资源序号命名"
echo ""
read -r -p "按 Enter 关闭..."
