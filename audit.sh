#!/bin/bash
# LaborLink feature audit — run from project root (folder containing laborlink-backend and laborlink-frontend)

BE="laborlink-backend"
FE="laborlink-frontend/src"

check() {
  local label="$1"
  local pattern="$2"
  local scope="$3"
  count=$(grep -rl "$pattern" $scope --include="*.js" --include="*.jsx" 2>/dev/null | wc -l | tr -d ' ')
  if [ "$count" -gt 0 ]; then
    echo "✅ $label"
  else
    echo "❌ MISSING: $label"
  fi
}

echo "=== IDENTITY & REGISTRATION ==="
check "Worker ID generation format LL-STATE-DISTRICT" "LL-" "$BE"
check "Worker ID Card / PDF generation" "pdfkit\|PDFDocument\|generateIDCard" "$BE"
check "Public worker profile route" "public" "$BE/routes/workerRoutes.js"
check "Phone update route" "updateWorkerPhone" "$BE"

echo ""
echo "=== ATTENDANCE ==="
check "Missed call attendance" "missedCallAttendance\|missed-call" "$BE"
check "QR code attendance" "qr-scan\|qrCode" "$BE"
check "Supervisor OTP dual verification" "otp/generate\|otp/verify" "$BE"
check "Attendance Map component" "AttendanceMap" "$FE"
check "Offline attendance / IndexedDB" "IndexedDB\|indexedDB\|useOffline" "$FE"
check "Socket.io live updates" "socket.io\|useSocket" "$FE $BE"

echo ""
echo "=== WAGES & PAYMENTS ==="
check "Wage calculation engine" "overtime\|nightDiff\|restDayBonus" "$BE"
check "SMS wage receipt" "WageReceiptCard\|sendWageReceipt" "$FE $BE"
check "Payment reminder cron" "payment-reminder\|paymentReminder" "$BE"
check "Auto-dispute for unpaid" "disputeEscalation\|autoDispute" "$BE"
check "UPI deep link" "upi://" "$FE $BE"
check "GST invoice generation" "invoice\|CGST\|SGST" "$BE"

echo ""
echo "=== DISPUTES ==="
check "Dispute filing route" "disputes/create" "$BE"
check "Escalation chain" "disputeEscalation" "$BE"
check "DisputeTimer component" "DisputeTimer" "$FE"
check "Anonymous disputes" "anonymous" "$BE/routes/disputeRoutes.js"
check "Voice note recording" "MediaRecorder\|voiceNote" "$FE"

echo ""
echo "=== WAGE ADVANCE ==="
check "Advance eligibility route" "advance.*eligible\|eligible.*advance" "$BE"
check "Zero interest enforcement" "interest.*0\|zeroInterest" "$BE"

echo ""
echo "=== BOCW SYSTEM ==="
check "BOCW counter/milestones" "bocwDays\|BOCWMilestonePanel" "$FE $BE"
check "BOCW day-90 celebration" "trigger-bocw-90\|triggerBOCW90" "$FE $BE"
check "BOCW progress bar" "BOCWMilestonePanel\|bocwFunnel" "$FE"

echo ""
echo "=== GOVT SCHEMES ==="
check "Scheme matching route" "schemes/eligible\|schemeRoutes" "$BE"
check "Scheme opt-out" "optout" "$BE"
check "Benefits tab (frontend)" "Benefits.jsx" "$FE"

echo ""
echo "=== SOS SYSTEM ==="
check "SOS trigger route" "sos/trigger" "$BE"
check "SOSButton component" "SOSButton" "$FE"
check "SOSAlert component" "SOSAlert" "$FE"
check "Women's safety check" "womenSafety\|safetyCheck\|8 PM\|20:00" "$BE"

echo ""
echo "=== JOB MATCHING ==="
check "Job matching formula" "skillMatch\|distanceScore\|streakBonus" "$BE"
check "Fair wage indicator" "fair-rate\|fairWage\|FairWage" "$FE $BE"
check "Job Feed page" "JobFeed.jsx" "$FE"
check "Digital contract generation" "contract.*pdf\|generateContract" "$BE"

echo ""
echo "=== CONTRACTOR SYSTEM ==="
check "Contractor registration/login" "contractor/register\|contractor/login" "$BE"
check "GSTIN verification" "verify-gstin\|GSTIN" "$BE"
check "License upload" "license/upload" "$BE"
check "Trust score" "trustScore" "$BE"
check "Contractor rating component" "ContractorRating" "$FE"
check "Blacklisting logic" "isBlacklisted\|blacklist" "$BE"

echo ""
echo "=== SUPERVISOR DASHBOARD ==="
check "Supervisor dashboard page" "SupervisorDashboard.jsx" "$FE"
check "Weather alerts" "WeatherAlert\|openweather\|OPENWEATHER" "$FE $BE"
check "Worker Roster component" "WorkerRoster" "$FE"
check "Payment Panel component" "PaymentPanel" "$FE"

echo ""
echo "=== GOVT DASHBOARD ==="
check "Govt overview stats" "govt/overview" "$BE"
check "BOCW funnel analytics" "bocw/funnel" "$BE"
check "District breakdown" "workers/by-district" "$BE"
check "CSV export" "export/csv" "$BE"

echo ""
echo "=== IVR & SMS ==="
check "IVR incoming call handler" "ivr/incoming\|ivrRoutes" "$BE"
check "TwiML / text-to-speech" "twiml\|TwiML\|VoiceResponse" "$BE"
check "SMS router (VIVAD/STATUS/etc)" "VIVAD\|smsRoutes" "$BE"
check "Callback request/queue" "callback-request\|callback-queue" "$BE"

echo ""
echo "=== OFFLINE / PWA ==="
check "PWA config" "vite-plugin-pwa\|VitePWA" "laborlink-frontend"
check "Offline sync hook" "useOffline" "$FE"

echo ""
echo "=== SECURITY ==="
check "Rate limiting" "rateLimit\|express-rate-limit" "$BE"
check "Phone masking" "mask\|last4\|slice(-4)" "$BE"
check "Input validation" "express-validator" "$BE"

echo ""
echo "=== VOICE & ACCESSIBILITY ==="
check "Read Aloud component" "ReadAloud" "$FE"
check "Language selector" "LanguageSelector" "$FE"
check "Aadhaar OCR (tesseract)" "tesseract" "$FE"

echo ""
echo "=== DEMO CONTROL ==="
check "Demo control panel" "DemoControl.jsx" "$FE"
check "Demo password gate" "DEMO_PASSWORD" "$FE $BE"
check "Demo reset" "demo/reset" "$BE"

echo ""
echo "=== AUDIT DONE ==="
