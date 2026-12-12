#!/bin/bash
# 跑全部測試：bash tests/run_all.sh（在 repo 根目錄執行）
# 需要：node、python3、playwright（pip install playwright && playwright install chromium）
cd "$(dirname "$0")/.."; ROOT=$(pwd); A=$ROOT/app/js; mkdir -p /tmp/bw-shots
python3 tests/serve.py "$ROOT/app" >/dev/null 2>&1 & SRV=$!; sleep 1
fail=0
run(){ if node "$@" >/tmp/bw-n.txt 2>&1; then echo "ok   $1"; else echo "FAIL $1"; tail -3 /tmp/bw-n.txt; fail=1; fi; }
run tests/calc.test.js $A/calc.js
run tests/ck.test.js $A/parse.js $A/calc.js
run tests/parse.test.js $A/parse.js
run tests/title.test.js $A/parse.js
run tests/vol.test.js $A/parse.js
run tests/wish.test.js $A/parse.js $A/calc.js
run tests/xlsx.test.js $ROOT/app/vendor/xlsx-lite.js
for f in tests/ui.py tests/ui[0-9]*.py; do
  out=$(cd tests && timeout 200 python3 "$(basename "$f")" 2>&1); rc=$?
  last=$(echo "$out" | grep -i "errors\|RESULT" | tail -1)
  chk=$(echo "$last" | sed "s#'FAIL https://fonts[^']*'##g")
  if [ $rc -ne 0 ] || echo "$chk" | grep -q "FAIL\|pageerror\|CSP"; then echo "FAIL $f :: $last"; fail=1; else echo "ok   $f"; fi
done
kill $SRV 2>/dev/null
# 註：ui8 在沒有網路的環境會出現 Google 字型載入失敗，屬正常
exit $fail
