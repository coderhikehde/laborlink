#!/bin/bash
# LaborLink full project health check
# Run from project root (folder containing laborlink-backend and laborlink-frontend)

echo "════════════════════════════════════════"
echo "1. BACKEND — syntax check every .js file"
echo "════════════════════════════════════════"
cd laborlink-backend
BACKEND_ERRORS=0
for f in $(find . -name "*.js" -not -path "./node_modules/*"); do
  result=$(node --check "$f" 2>&1)
  if [ $? -ne 0 ]; then
    echo "❌ SYNTAX ERROR in $f:"
    echo "$result"
    echo "---"
    BACKEND_ERRORS=$((BACKEND_ERRORS+1))
  fi
done
if [ $BACKEND_ERRORS -eq 0 ]; then
  echo "✅ No backend syntax errors found"
else
  echo "❌ $BACKEND_ERRORS backend file(s) with syntax errors"
fi

echo ""
echo "════════════════════════════════════════"
echo "2. BACKEND — check every route file is actually mounted in server.js"
echo "════════════════════════════════════════"
for f in routes/*.js; do
  base=$(basename "$f")
  if ! grep -q "$base" server.js; then
    echo "⚠️  $base exists but is NOT mounted in server.js"
  fi
done
echo "(done — no output above this line means all route files are mounted)"

echo ""
echo "════════════════════════════════════════"
echo "3. BACKEND — .env required keys check"
echo "════════════════════════════════════════"
if [ -f .env ]; then
  for key in MONGODB_URI JWT_SECRET PORT; do
    val=$(grep "^${key}=" .env | cut -d'=' -f2-)
    if [ -z "$val" ]; then
      echo "❌ $key is EMPTY in .env"
    else
      echo "✅ $key is set"
    fi
  done
  fast2sms=$(grep "^FAST2SMS_API_KEY=" .env | cut -d'=' -f2-)
  if [ -z "$fast2sms" ]; then
    echo "⚠️  FAST2SMS_API_KEY is empty — SMS will run in SIMULATED mode, not send real SMS"
  else
    echo "✅ FAST2SMS_API_KEY is set — real SMS will send"
  fi
else
  echo "❌ .env file not found!"
fi

echo ""
echo "════════════════════════════════════════"
echo "4. FRONTEND — full build check (catches syntax + missing imports + broken JSX)"
echo "════════════════════════════════════════"
cd ../laborlink-frontend
npm run build 2>&1 | tee /tmp/build_output.log
if grep -qi "error" /tmp/build_output.log; then
  echo ""
  echo "❌ FRONTEND BUILD FAILED — see errors above"
else
  echo ""
  echo "✅ Frontend builds cleanly with no errors"
fi

echo ""
echo "════════════════════════════════════════"
echo "5. FRONTEND — check every import resolves to a real file"
echo "════════════════════════════════════════"
cd src
MISSING_IMPORTS=0
for f in $(find . -name "*.jsx" -o -name "*.js"); do
  dir=$(dirname "$f")
  grep -oE "from ['\"]\.\.?/[^'\"]+['\"]" "$f" 2>/dev/null | sed -E "s/from ['\"]//;s/['\"]//" | while read -r imp; do
    resolved="$dir/$imp"
    if [ ! -f "$resolved" ] && [ ! -f "$resolved.js" ] && [ ! -f "$resolved.jsx" ] && [ ! -f "$resolved/index.js" ]; then
      echo "❌ $f imports '$imp' — file not found at $resolved(.js/.jsx)"
    fi
  done
done
echo "(done — no ❌ lines above means all relative imports resolve)"

echo ""
echo "════════════════════════════════════════"
echo "6. GIT — uncommitted changes check"
echo "════════════════════════════════════════"
cd ../../..
git status --short
if [ -z "$(git status --short)" ]; then
  echo "✅ Everything committed"
else
  echo "⚠️  You have uncommitted changes (shown above) — commit before your demo in case something goes wrong and you need to revert"
fi

echo ""
echo "════════════════════════════════════════"
echo "HEALTH CHECK COMPLETE"
echo "════════════════════════════════════════"
