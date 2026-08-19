# LaborLink — Testing Guide

Test every feature end-to-end. Frontend: **http://localhost:4173/** (production build) or **http://localhost:5173/** (dev). Backend: `http://localhost:5000`.

---

## 0. Setup (once)

```bash
# Terminal 1 — backend
cd laborlink-backend && node server.js

# Terminal 2 — frontend (production build)
cd laborlink-frontend && npm run build && npx vite preview --port 4173

# OR dev server:
cd laborlink-frontend && npm run dev   # http://localhost:5173
```

**Demo IDs:** Worker `LL-KA-BLR-000001` · Site `DEMO-SITE-001` · Contractor `DEMO-CONT-001` (login `contractor@demo.com` / check ContractorLogin page for demo credentials).

---

## 1. Landing Page (`/`)

| Step | Action | Expected |
|---|---|---|
| 1 | Open `/` | Hero "LaborLink", stats, features, 5 portal cards render |
| 2 | Click **Get Started — Register** | Goes to `/app/register` |
| 3 | Click **Demo Control Panel** | Goes to `/demo-control` |
| 4 | Click each portal card (Worker, CSC, Supervisor, Contractor, Govt) | Each opens its portal |
| 5 | Scroll to footer | Footer with SIH badge |

---

## 2. Demo Control Panel (`/demo-control`)

| Step | Action | Expected |
|---|---|---|
| 1 | Click **📞 Missed Call** | Log: success — attendance marked for worker |
| 2 | Click **💸 Checkout** | Log: success — wages calculated for the day |
| 3 | Click **🏛️ BOCW Day 90** | Log: success — worker hits BOCW 90-day milestone |
| 4 | Click **🆘 Trigger SOS** | Log: success — real-time SOS broadcast (see §10) |
| 5 | Click **🔄 Reset All Data** | Log: success — data reset |
| 6 | Quick Links row | Each link navigates to the portal |

---

## 3. Worker Registration (`/app/register`)

| Step | Action | Expected |
|---|---|---|
| 1 | Fill name, phone (e.g. `9876543210`) | Fields accept input |
| 2 | Click **Send OTP** | Success toast — OTP sent (check backend log / demo OTP) |
| 3 | Enter OTP, click **Verify** | OTP verified |
| 4 | Enter Aadhaar **last 4 digits** (4 numbers only) | Validation rejects wrong length |
| 5 | Select skills (mason, carpenter, etc.) | Multi-select works |
| 6 | Enter emergency contact `{name, phone}` | Required fields validate |
| 7 | Play **audio consent** (🔊 Read Aloud) | Browser speaks the consent text in Hindi |
| 8 | Tap **Agree & Register** | Success — worker ID `LL-STATE-DIST-XXXXXX` shown |
| 9 | Try again with a different phone | Same flow works |

> **CSC path (dual-path registration):** visit `/csc`, same form + CSC agent code. Both paths create the same worker record.

---

## 4. Worker App (`/app`)

### Attendance — 3 modes
| Step | Action | Expected |
|---|---|---|
| 1 | Open `/app` → Attendance card | Shows today's status |
| 2 | **Mode 1 — Missed call:** use Demo Panel "📞 Missed Call" | Attendance marked "Present" via missed call |
| 3 | **Mode 2 — QR scan:** open `/app`, tap "Scan QR" | Camera opens; scan any QR → attendance marked |
| 4 | **Mode 3 — Supervisor OTP:** tap "Enter OTP" → type 6-digit code (get from Supervisor → OTP tab) | Attendance marked |
| 5 | Check **📍 Attendance Map** in Supervisor portal | Worker marker appears within geofence |

### Wages (`/app/wages`)
| Step | Action | Expected |
|---|---|---|
| 1 | Do Missed Call + Checkout in Demo Panel | New wage receipt appears |
| 2 | Expand receipt | Breakdown: base pay, overtime, night bonus, deductions, net pay |
| 3 | Latest paid receipt shows **📩 SMS Receipt** (phone-style bubble) | Shows "₹X PAID" + receipt ID |
| 4 | Click "File Dispute" on a receipt | Goes to dispute form with receipt pre-filled |

### Disputes (`/app/dispute`)
| Step | Action | Expected |
|---|---|---|
| 1 | Select contractor, amount, reason | Form validates |
| 2 | Record a **voice note** (🎤 hold to record) | Audio attaches to dispute |
| 3 | Submit | Dispute created — status shown |
| 4 | Check **Dispute Inbox** in Supervisor portal | New dispute appears with timer |
| 5 | Demo: trigger auto-escalation (4 levels) — Supervisor responds → escalates to Contractor → Govt | Status advances level by level |

### Advance (`/app/advance`)
| Step | Action | Expected |
|---|---|---|
| 1 | Check eligibility | Shows max zero-interest advance (e.g. ₹2,000) |
| 2 | Request ₹500 | Approved instantly |
| 3 | Check `/app/wages` after next checkout | Advance deduction `-₹500` in receipt |

### Benefits / BOCW (`/app/benefits`)
| Step | Action | Expected |
|---|---|---|
| 1 | Open Benefits | Auto-matched schemes: BOCW, Ayushman Bharat, PM Vishwakarma, scholarships |
| 2 | Tap BOCW progress card | Milestones Day 1 → 30 → 60 → 80 → 90 → Enrolled |
| 3 | Demo Panel: **🏛️ BOCW Day 90** | Progress jumps to "Enrolled" |

### Helpline (`/app/helpline`)
| Step | Action | Expected |
|---|---|---|
| 1 | Open Helpline | 1800 number, language selector, voice read-aloud |
| 2 | Tap language (Hindi/Kannada/Tamil…) | UI text switches |
| 3 | Tap "Call Helpline" | `tel:` link opens dialer |

### SOS (`/app` red button bottom-right)
| Step | Action | Expected |
|---|---|---|
| 1 | Tap **🆘 SOS** | Confirmation modal appears |
| 2 | Tap **Haan, Emergency Hai** | Full-screen alert "Madad Aa Rahi Hai" — contacts notified + GPS shared |
| 3 | (After 8 PM) same flow | Extra **🤫 Silent SOS** button appears |
| 4 | Silent SOS | Alert screen without sound; police notified silently |

---

## 5. CSC Portal

| Step | Action | Expected |
|---|---|---|
| 1 | `/csc` — register a worker | Same flow as §3 with CSC agent code |
| 2 | `/csc/lookup` — enter worker ID | Worker record displayed (name, state, district, skills) |
| 3 | Open `/public/LL-KA-BLR-000001` | **Public profile** — verifiable QR card (no phone/aadhaar shown) |

---

## 6. Supervisor Dashboard (`/supervisor`)

| Tab | Step | Expected |
|---|---|---|
| 👷 Roster | View list | All site workers with today's presence |
| 📍 Attendance | Map view | **Geofence circle** around site + worker markers inside/outside |
| 💸 Payments | Click **Pay** on a pending worker | Payment processes → **UPI deep link** opens (on mobile) |
| | Click **Pay All** | Bulk payment with 300ms stagger |
| | Click **Hold** + reason | Status → "Held" (dispute hold) |
| 🏛️ BOCW | Milestone panel | Per-worker BOCW day progress + "Notify approaching 90" button |
| 🔑 OTP | **Generate OTP** | 6-digit code shown — worker uses it in §4 Mode 3 |
| 📷 QR | QR display | Site QR shown — worker scans in §4 Mode 2 |
| ⚖️ Disputes | Inbox | Dispute with countdown timer; **Respond** → escalates to next level |
| Weather card (top) | During heat alert (temp ≥ 40°) | Red alert + **Acknowledge Alert** → enter supervisor name → confirmed |

---

## 7. Contractor Portal

| Tab | Step | Expected |
|---|---|---|
| — | Login `/contractor/login` (or register) | JWT session saved |
| 📊 Stats | Header banner | **Trust Score /5** with color code + posting rights |
| | Open 5+ disputes (via worker disputes) | Banner flips to **⛔ BLACKLISTED**, job posting blocked |
| 📋 Post Job | Fill title/site/wage, post | Appears in Worker Job Feed |
| 💸 Payments | Pay workers | UPI intent + GST invoice data |
| ⭐ Ratings | View own ratings | Anonymous ratings with comment, no worker identity |
| 🔍 Audit | Audit flags | Compliance flags (license, GSTIN, blacklist) with resolve |
| 📄 GST | **Generate GST Invoice** | Invoice generated (HSN 9985, 18%) |
| | **Export Payment Reports** | CSV download |

---

## 8. Government Dashboard (`/govt`)

| Tab | Step | Expected |
|---|---|---|
| 📊 Overview | View | Stats: workers, sites, wages paid, disputes, BOCW, SOS |
| | **Export Worker Data (CSV)** | CSV downloads with all workers |
| 🗺️ Heat Map | View | **District heat map** of worker density (India map) |
| 🏛️ BOCW | Funnel | Day1→Day30→Day60→Day80→Day90→Enrolled bars |
| ⚖️ Disputes | Analytics | Per-contractor: resolved/pending/escalated + **⚠️ Blacklisted** badge at 5+ |
| 📋 Schemes | Enrollment | Eligible vs enrolled + gap per scheme |
| Top-right | **Export** | Full CSV export |

---

## 9. Anonymous Rating (`/app/rate`)

| Step | Action | Expected |
|---|---|---|
| 1 | Open `/app/rate` | "Rate Your Contractor" |
| 2 | Select contractor + optional job ID | — |
| 3 | Rate 3 sliders (payment, safety, behavior) | Emoji labels update |
| 4 | Optional comment → Submit | "Shukriya!" — anonymous |
| 5 | Check Contractor → ⭐ Ratings | Rating appears **without worker name** |

---

## 10. Real-Time (Socket.io)

| Step | Action | Expected |
|---|---|---|
| 1 | Open Supervisor dashboard in one tab | — |
| 2 | Demo Panel: **🆘 Trigger SOS** | Supervisor tab instantly shows full-screen red **SOS ALERT** with Google Maps link — must Acknowledge |
| 3 | Worker attendance via demo | Supervisor roster updates live |

---

## 11. Other

| Feature | How to test | Expected |
|---|---|---|
| **IVR job offer** | Open `/app/jobs` and wait ~4s | Simulated incoming call with IVR steps — press **1** Accept (job accepted) or **9** Cancel |
| **Job matching** | `/app/jobs` | Jobs matched to worker's skills + fair-rate (district/skill) |
| **Weather alert** | Open `/supervisor` | Live weather from Open-Meteo for Bangalore; red card when ≥40°C |
| **Offline mode** | DevTools → Network → Offline → refresh `/app` | Sync status indicator; app still renders |
| **Privacy / DPDP** | Open `/privacy` | Consent policy, data rights, DPDP compliance text |
| **Language** | `/app/helpline` or registration | LanguageSelector switches UI language |
| **Read-aloud** | Any consent/benefits text → 🔊 | Browser TTS speaks the text |

---

## 12. Quick Smoke Test (5 min demo script)

1. `/demo-control` → **Missed Call** → **Checkout**
2. `/app/wages` → see receipt + SMS bubble
3. `/app` → tap **SOS** → confirm → dismiss
4. `/supervisor` → see worker present → **Pay All**
5. `/govt` → overview stats + heat map
6. `/contractor/login` → trust score banner visible
7. `/app/jobs` → IVR call → press 1

Done — all features verified.