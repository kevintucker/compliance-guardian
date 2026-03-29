import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({ dest: 'uploads/', limits: { fileSize: 500 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());

const TWELVELABS_API_KEY = process.env.TWELVELABS_API_KEY;
const TWELVELABS_BASE = 'https://api.twelvelabs.io/v1.2';
const LTXV_API_KEY = process.env.LTXV_API_KEY;
const LTXV_BASE = 'https://api.ltx.video/v1';

// ─── Helper: poll for task completion ────────────────────────────────────────
async function pollTask(taskId) {
  for (let i = 0; i < 120; i++) {
    await new Promise(r => setTimeout(r, 5000));
    const res = await fetch(`${TWELVELABS_BASE}/tasks/${taskId}`, {
      headers: { 'x-api-key': TWELVELABS_API_KEY }
    });
    const data = await res.json();
    if (data.status === 'ready') return data;
    if (data.status === 'failed') throw new Error('Indexing failed: ' + JSON.stringify(data));
  }
  throw new Error('Task timed out');
}

// ─── Helper: get or create compliance index ──────────────────────────────────
async function getOrCreateIndex() {
  const listRes = await fetch(`${TWELVELABS_BASE}/indexes?page_limit=10`, {
    headers: { 'x-api-key': TWELVELABS_API_KEY }
  });
  const listData = await listRes.json();
  const existing = listData.data?.find(i => i.name === 'compliance-guardian-v1');
  if (existing) return existing._id;

  const createRes = await fetch(`${TWELVELABS_BASE}/indexes`, {
    method: 'POST',
    headers: { 'x-api-key': TWELVELABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'compliance-guardian-v1',
      models: [
        { name: 'pegasus1.2', options: ['visual', 'audio'] },
        { name: 'marengo2.7', options: ['visual', 'audio', 'text_in_video'] }
      ]
    })
  });
  const createData = await createRes.json();
  if (!createData._id) throw new Error('Failed to create index: ' + JSON.stringify(createData));
  return createData._id;
}

// ─── Route: upload file ───────────────────────────────────────────────────────
app.post('/api/upload', upload.single('video'), async (req, res) => {
  try {
    if (!TWELVELABS_API_KEY) return res.status(500).json({ error: 'TWELVELABS_API_KEY not set' });

    const indexId = await getOrCreateIndex();
    const filePath = req.file.path;
    const fileName = req.file.originalname;

    const form = new FormData();
    form.append('index_id', indexId);
    form.append('video_file', fs.createReadStream(filePath), { filename: fileName });

    const uploadRes = await fetch(`${TWELVELABS_BASE}/tasks`, {
      method: 'POST',
      headers: { 'x-api-key': TWELVELABS_API_KEY, ...form.getHeaders() },
      body: form
    });
    const uploadData = await uploadRes.json();
    if (!uploadData._id) throw new Error('Upload failed: ' + JSON.stringify(uploadData));

    // Clean up temp file
    fs.unlink(filePath, () => {});

    res.json({ taskId: uploadData._id, indexId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Route: ingest YouTube URL ────────────────────────────────────────────────
app.post('/api/ingest-url', async (req, res) => {
  try {
    if (!TWELVELABS_API_KEY) return res.status(500).json({ error: 'TWELVELABS_API_KEY not set' });
    const { url } = req.body;
    const indexId = await getOrCreateIndex();

    const taskRes = await fetch(`${TWELVELABS_BASE}/tasks`, {
      method: 'POST',
      headers: { 'x-api-key': TWELVELABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ index_id: indexId, video_url: url })
    });
    const taskData = await taskRes.json();
    if (!taskData._id) throw new Error('URL ingest failed: ' + JSON.stringify(taskData));

    res.json({ taskId: taskData._id, indexId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Route: poll task status ──────────────────────────────────────────────────
app.get('/api/task/:taskId', async (req, res) => {
  try {
    const taskRes = await fetch(`${TWELVELABS_BASE}/tasks/${req.params.taskId}`, {
      headers: { 'x-api-key': TWELVELABS_API_KEY }
    });
    const data = await taskRes.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Route: run compliance analysis ──────────────────────────────────────────
app.post('/api/analyze', async (req, res) => {
  try {
    const { videoId, checks } = req.body;

    const checkDescriptions = {
      alcohol: 'alcohol or tobacco products (beer, wine, spirits, cigarettes, vaping products) visible near or associated with minors (anyone appearing under 18)',
      explicit: 'explicit sexual content, nudity, or adult material that would violate broadcast standards',
      hate: 'hate speech, discriminatory language, slurs, or content targeting people based on race, religion, gender, or other protected characteristics',
      copyright: 'visible branded logos, trademarks, or copyrighted watermarks that could create licensing violations (e.g., Nike swoosh, Coca-Cola logo, copyrighted artwork)'
    };

    const activeChecks = checks.map(c => checkDescriptions[c]).filter(Boolean);
    const checkList = activeChecks.map((c, i) => `${i + 1}. ${c}`).join('\n');

    const prompt = `You are a professional broadcast compliance officer reviewing video content. Analyze this video carefully and identify any compliance violations.

Check for the following violation types:
${checkList}

For EACH violation found, respond with a JSON array. Each item must have:
- "type": one of "alcohol_minor", "explicit", "hate_speech", "copyright"
- "timestamp_start": start time in seconds (number)
- "timestamp_end": end time in seconds (number)
- "severity": "low", "medium", or "high"
- "description": specific factual description (e.g., "Beer bottle visible in frame while child approximately 8-10 years old is seated at table")
- "confidence": 0.0 to 1.0
- "recommendation": what action to take (blur, mute, cut, flag for legal review)

If no violations are found, return an empty array [].

Respond with ONLY valid JSON array. No other text.`;

    const analyzeRes = await fetch(`${TWELVELABS_BASE}/generate`, {
      method: 'POST',
      headers: { 'x-api-key': TWELVELABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video_id: videoId,
        prompt,
        temperature: 0.1
      })
    });

    const analyzeData = await analyzeRes.json();
    if (!analyzeData.data) throw new Error('Analysis failed: ' + JSON.stringify(analyzeData));

    let violations = [];
    try {
      const raw = analyzeData.data.trim();
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      violations = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      violations = [];
    }

    // Generate an overall summary
    const summaryRes = await fetch(`${TWELVELABS_BASE}/generate`, {
      method: 'POST',
      headers: { 'x-api-key': TWELVELABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video_id: videoId,
        prompt: 'Provide a 2-sentence executive summary of this video content for compliance review purposes. Be factual and concise.',
        temperature: 0.3
      })
    });
    const summaryData = await summaryRes.json();
    const summary = summaryData.data || '';

    res.json({ violations, summary, videoId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Route: generate LTX replacement clip ────────────────────────────────────
app.post('/api/generate-replacement', async (req, res) => {
  try {
    if (!LTXV_API_KEY) return res.status(500).json({ error: 'LTXV_API_KEY not set' });
    const { violationType, description, timestampStart, timestampEnd } = req.body;

    const rawDuration = Math.ceil((timestampEnd || 5) - (timestampStart || 0));
    const duration = Math.min(Math.max(rawDuration, 3), 20);

    const basePrompts = {
      alcohol_minor:  'A wholesome family-friendly outdoor scene, children playing in a sunny park, no alcohol or substances present, warm natural light',
      explicit:       'A clean professional environment, people working in a bright modern office, appropriate for all audiences',
      hate_speech:    'A diverse and inclusive community gathering, people from different backgrounds smiling and talking, positive uplifting atmosphere',
      copyright:      'A generic product on a clean white studio surface, soft diffused lighting, no visible brand logos or trademarks',
    };

    const base = basePrompts[violationType] || 'A neutral professional scene appropriate for all audiences';
    const prompt = `${base}. Cinematic quality, smooth camera movement, high detail. Context: replacing "${description}".`;

    const ltxRes = await fetch(`${LTXV_BASE}/text-to-video`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LTXV_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        model: 'ltx-2-3-fast',
        duration,
        resolution: '1920x1080',
        fps: 24,
        generate_audio: false,
      }),
    });

    if (!ltxRes.ok) {
      const errText = await ltxRes.text();
      throw new Error(`LTX generation failed (${ltxRes.status}): ${errText}`);
    }

    const arrayBuffer = await ltxRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="replacement-${violationType}-${Date.now()}.mp4"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  } catch (err) {
    console.error('[generate-replacement]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Route: get video metadata ────────────────────────────────────────────────
app.get('/api/video/:videoId', async (req, res) => {
  try {
    const indexId = await getOrCreateIndex();
    const r = await fetch(`${TWELVELABS_BASE}/indexes/${indexId}/videos/${req.params.videoId}`, {
      headers: { 'x-api-key': TWELVELABS_API_KEY }
    });
    res.json(await r.json());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ Compliance Guardian server running on :${PORT}`));
