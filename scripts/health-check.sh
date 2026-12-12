#!/usr/bin/env bash
# Checks that the portfolio, every demo and the services behind them respond.
# Run daily by .github/workflows/health.yml; a failed run makes GitHub email the repo owner.
set -u
SITE="${SITE:-https://waheed-iqbal.vercel.app}"
fail=0

check() { # name, expected-text, curl args...
  local name="$1" want="$2"; shift 2
  local body code
  body=$(curl -sS -L --max-time 60 -w '\n%{http_code}' "$@" 2>&1); code="${body##*$'\n'}"; body="${body%$'\n'*}"
  if [[ "$code" == 2* && "$body" == *"$want"* ]]; then echo "ok    $name ($code)"; else echo "FAIL  $name (HTTP $code)"; fail=1; fi
}

check "Home page"               "Applied AI Engineer"      "$SITE/"
check "CV download"             "%PDF"                     "$SITE/Waheed-Iqbal-Applied-AI-Engineer-CV.pdf"
check "X-ray demo page"         "Tooth segmentation"       "$SITE/work/dental-xray"
check "X-ray model (Hugging Face)" ""                      -r 0-1023 "https://huggingface.co/Waheed007/dental-teeth-yolo26s-seg/resolve/main/yolo26s-seg-teeth-fp16w.onnx"
check "PaperLens demo page"     "PaperLens"                "$SITE/work/paperlens"
check "PaperLens API"           "qlora"                    "$SITE/api/paperlens/papers"
check "Payroll demo page"       "Payroll agent"            "$SITE/work/payroll-agent"
check "Payroll API"             "draft"                    -X POST -H 'Content-Type: application/json' -d '{"ctx":{}}' "$SITE/api/payroll/state"
check "People analytics page"  "CCTV people analytics"    "$SITE/work/people-analytics"
check "People model file"      ""                         -r 0-1023 "$SITE/models/people-yolo26n.onnx"
check "Ask Waheed API"          "\"status\":\"ok\""        "https://ask-waheed.vercel.app/health"
check "Chatbot knowledge feed"  "# Portfolio (latest)"     "$SITE/api/knowledge"

exit $fail
