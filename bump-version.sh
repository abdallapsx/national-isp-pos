#!/bin/sh
# الاستعمال: ./bump-version.sh 1.2 "ملاحظات التحديث"
V="$1"; N="${2:-تحديث}"
[ -z "$V" ] && echo "اكتب رقم النسخة" && exit 1
sed -i -E "s/const APP_VERSION = '[^']+'/const APP_VERSION = '$V'/" js/app.js
sed -i -E "s/\?v=[0-9.]+/?v=$V/g" index.html
sed -i -E "s/const CACHE = 'watani-pos-[^']+'/const CACHE = 'watani-pos-$V'/" sw.js
printf '{ "version": "%s", "date": "%s", "notes": "%s" }\n' "$V" "$(date +%F)" "$N" > version.json
echo "النسخة صارت v$V"
