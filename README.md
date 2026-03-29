# 🛡️ Compliance Guardian

> AI-powered broadcast compliance review with timestamped, auditable violation reports.
> Built with TwelveLabs Pegasus + Marengo for the NAB 2026 Hackathon.

---

## What It Does

Upload a video (file or URL) → select compliance checks → get a full report in minutes.

**Detects:**
- 🍺 Alcohol/tobacco products near minors
- 🔞 Explicit or adult content
- 🚫 Hate speech and discriminatory language
- ™️ Unauthorized copyright/trademark usage

**Output:**
- Timestamped violations with severity (high/medium/low)
- Confidence score per violation
- Recommended action (blur, mute, cut, legal review)
- Visual timeline overlay
- Export to JSON or CSV for legal/compliance teams

---

## Stack

| Layer | Tech |
|---|---|
| Video AI | TwelveLabs Pegasus (analysis) + Marengo (indexing) |
| Backend | Node.js + Express |
| Frontend | React + Vite |
| Infra | AWS Bedrock (production), TwelveLabs Cloud (hackathon) |

---

## Setup (< 5 minutes)

### 1. Install dependencies

```bash
npm install          # installs root
npm run install:all  # installs server + client
```

### 2. Add your TwelveLabs API key

```bash
cp server/.env.example server/.env
# Edit server/.env and paste your TWELVELABS_API_KEY
```

Get your key at: https://api.twelvelabs.io

### 3. Run

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

---

## API Endpoints

| Method | Route | Description |
|---|---|---|
| POST | `/api/upload` | Upload video file (multipart) |
| POST | `/api/ingest-url` | Ingest video from URL |
| GET | `/api/task/:taskId` | Poll indexing status |
| POST | `/api/analyze` | Run Pegasus compliance analysis |
| GET | `/api/video/:videoId` | Get video metadata |

---

## How The Analysis Works

1. **Ingest** — Video is uploaded to TwelveLabs and indexed by Marengo (multimodal embeddings: visual + audio + speech)
2. **Analyze** — Pegasus receives a structured compliance prompt listing violation categories
3. **Parse** — Response is parsed as structured JSON with timestamps, severity, and recommendations
4. **Report** — Results are displayed in an auditable UI and exported as JSON/CSV

### The Pegasus prompt strategy

The key insight: Pegasus understands *context*, not just objects. Instead of asking "is there a beer bottle?", we ask:

> "Are there alcohol products visible near or associated with anyone appearing under 18?"

This catches the violation (beer bottle at a kid's birthday party) while ignoring benign cases (bar scene with adults).

---

## Demo Script (5 minutes)

1. Drop in a 2-minute video clip with a mixed scene
2. Select all 4 check types
3. Hit "Run Compliance Analysis"
4. Show the violation timeline while indexing completes (~2 min)
5. Walk through flagged violations: timestamp → description → recommendation
6. Export JSON report — show it's ready for legal team review

**Key talking points:**
- "Manual compliance review runs at 1:1 ratio — one hour watching per hour of content"
- "A single violation can cost $10K–$10M in regulatory fines"
- "This runs in 2–3 minutes on a video that would take a human 30 minutes to review"
- "Every violation is auditable — timestamp, confidence score, and recommended action"

---

## Production Path (Post-Hackathon)

- Move API key to AWS Secrets Manager
- Use AWS Bedrock for TwelveLabs access (enterprise governance)
- Add Baseten for model serving at scale
- Webhook callbacks instead of polling
- Adobe Premiere / Avid panel plugin for in-NLE review
- SCTE-35 marker export for broadcast automation

---

## Business Case

| Metric | Current | With Compliance Guardian |
|---|---|---|
| Review speed | 1:1 ratio (1hr/1hr) | ~2 min per hour of content |
| Cost per hour reviewed | $50–100 (human) | ~$0.10 (API cost) |
| Violation miss rate | ~15% (human fatigue) | Consistent coverage |
| Audit trail | Manual notes | Structured JSON export |
