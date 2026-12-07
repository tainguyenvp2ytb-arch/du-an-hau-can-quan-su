const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const multer = require('multer');
const { ensureSeedData } = require('./seed');
const orchestrator = require('./orchestrator');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const PROJECTS_DIR = path.join(DATA_DIR, 'projects');
const TTS_SCRIPT = path.join(ROOT_DIR, 'tts', 'kokoro_service.py');
const VENV_PYTHON = path.join(ROOT_DIR, 'tts', '.venv', 'Scripts', 'python.exe');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const PORT = Number(process.env.PORT || 8765);
const KOKORO_PORT = Number(process.env.KOKORO_PORT || 8766);

ensureSeedData(PROJECTS_DIR);

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Static serving for generated audio, uploaded footage, and rendered mp4 exports
app.use('/media', express.static(DATA_DIR));

// ==================== Kokoro Daemon Manager ====================
let kokoroProc = null;
let kokoroStartingPromise = null;
let kokoroLastError = null;

function httpJson(method, urlStr, bodyObj = null, timeoutMs = 180000) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const payload = bodyObj ? Buffer.from(JSON.stringify(bodyObj), 'utf-8') : null;
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': payload.length }
          : {},
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8');
          try {
            const json = JSON.parse(text);
            if (res.statusCode >= 400) {
              reject(new Error(json.error || `HTTP ${res.statusCode}`));
            } else {
              resolve(json);
            }
          } catch {
            reject(new Error(`Invalid JSON from Kokoro (${res.statusCode}): ${text.slice(0, 200)}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Kokoro request timed out'));
    });
    if (payload) req.write(payload);
    req.end();
  });
}

async function isKokoroHealthy() {
  try {
    const res = await httpJson('GET', `http://127.0.0.1:${KOKORO_PORT}/health`, null, 3000);
    return Boolean(res && res.ok);
  } catch {
    return false;
  }
}

async function ensureKokoroDaemon() {
  if (await isKokoroHealthy()) return true;
  if (kokoroStartingPromise) return kokoroStartingPromise;

  kokoroStartingPromise = (async () => {
    const pythonBin = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : 'python';
    kokoroLastError = null;
    console.log(`[Server] Starting Kokoro TTS daemon using ${pythonBin}...`);

    kokoroProc = spawn(
      pythonBin,
      [TTS_SCRIPT, '--serve', '--port', String(KOKORO_PORT), '--preload', 'b'],
      { cwd: ROOT_DIR, stdio: ['ignore', 'pipe', 'pipe'] }
    );

    kokoroProc.stdout.on('data', (d) => process.stdout.write(`[Kokoro] ${d}`));
    kokoroProc.stderr.on('data', (d) => {
      const msg = d.toString();
      process.stderr.write(`[Kokoro] ${msg}`);
      if (msg.toLowerCase().includes('error') || msg.toLowerCase().includes('traceback')) {
        kokoroLastError = msg.slice(-400);
      }
    });
    kokoroProc.on('exit', (code) => {
      console.log(`[Kokoro] Daemon exited with code ${code}`);
      kokoroProc = null;
    });

    // Wait up to 90s for initial model download/load
    const deadline = Date.now() + 90000;
    while (Date.now() < deadline) {
      if (await isKokoroHealthy()) {
        console.log('[Server] Kokoro TTS daemon is READY.');
        return true;
      }
      if (!kokoroProc) {
        throw new Error(kokoroLastError || 'Kokoro daemon exited unexpectedly');
      }
      await new Promise((r) => setTimeout(r, 1200));
    }
    throw new Error('Timed out waiting for Kokoro daemon to start');
  })();

  try {
    return await kokoroStartingPromise;
  } finally {
    kokoroStartingPromise = null;
  }
}

// ==================== Helpers ====================
function projectJsonPath(id) {
  return path.join(PROJECTS_DIR, id, 'project.json');
}

function readProject(id) {
  const p = projectJsonPath(id);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

function writeProject(project) {
  const dir = path.join(PROJECTS_DIR, project.id);
  fs.mkdirSync(path.join(dir, 'audio'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'exports'), { recursive: true });
  project.updatedAt = new Date().toISOString();
  fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify(project, null, 2), 'utf-8');
  return project;
}

function listProjects() {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  const entries = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true });
  const projects = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const pj = path.join(PROJECTS_DIR, e.name, 'project.json');
    if (fs.existsSync(pj)) {
      try {
        projects.push(JSON.parse(fs.readFileSync(pj, 'utf-8')));
      } catch {
        // skip corrupted
      }
    }
  }
  return projects.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
}

// ==================== In-memory Job Tracker ====================
const jobs = new Map();
function createJob(type, projectId) {
  const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const job = {
    id,
    type,
    projectId,
    status: 'running',
    progress: 0,
    message: 'Đang khởi tạo...',
    result: null,
    error: null,
    createdAt: new Date().toISOString(),
  };
  jobs.set(id, job);
  return job;
}

// ==================== Remotion Bundle Cache ====================
let cachedBundleLocation = null;
async function getRemotionBundle(onProgress) {
  if (cachedBundleLocation && fs.existsSync(cachedBundleLocation)) {
    return cachedBundleLocation;
  }
  const { bundle } = require('@remotion/bundler');
  const entryPoint = path.join(ROOT_DIR, 'remotion', 'index.ts');
  cachedBundleLocation = await bundle({
    entryPoint,
    onProgress: (p) => {
      const pct = p <= 1 ? Math.round(p * 100) : Math.round(p);
      if (onProgress) onProgress(Math.min(100, pct));
    },
  });
  return cachedBundleLocation;
}

// ==================== API Routes ====================
app.get('/api/health', async (_req, res) => {
  const kokoroReady = await isKokoroHealthy();
  res.json({ ok: true, port: PORT, kokoroReady, kokoroPort: KOKORO_PORT });
});

app.get('/api/tts/status', async (_req, res) => {
  const ready = await isKokoroHealthy();
  res.json({ ok: true, ready, starting: Boolean(kokoroStartingPromise), error: kokoroLastError });
});

app.post('/api/tts/start', async (_req, res) => {
  try {
    await ensureKokoroDaemon();
    res.json({ ok: true, ready: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

const FALLBACK_VOICES = [
  { id: 'bm_george', name: 'George (Anh - Nam, Tài liệu trầm ấm)', lang: 'b', gender: 'male' },
  { id: 'bm_lewis', name: 'Lewis (Anh - Nam, Đanh thép)', lang: 'b', gender: 'male' },
  { id: 'bm_daniel', name: 'Daniel (Anh - Nam, Tin tức BBC)', lang: 'b', gender: 'male' },
  { id: 'bm_fable', name: 'Fable (Anh - Nam, Kể chuyện)', lang: 'b', gender: 'male' },
  { id: 'am_michael', name: 'Michael (Mỹ - Nam, Phân tích quân sự)', lang: 'a', gender: 'male' },
  { id: 'am_adam', name: 'Adam (Mỹ - Nam, Sâu lắng)', lang: 'a', gender: 'male' },
  { id: 'am_fenrir', name: 'Fenrir (Mỹ - Nam, Mạnh mẽ)', lang: 'a', gender: 'male' },
  { id: 'am_onyx', name: 'Onyx (Mỹ - Nam, Trầm dày)', lang: 'a', gender: 'male' },
  { id: 'bf_emma', name: 'Emma (Anh - Nữ, Chuyên nghiệp)', lang: 'b', gender: 'female' },
  { id: 'af_heart', name: 'Heart (Mỹ - Nữ, Tự nhiên)', lang: 'a', gender: 'female' },
];

app.get('/api/tts/voices', async (_req, res) => {
  try {
    if (await isKokoroHealthy()) {
      const data = await httpJson('GET', `http://127.0.0.1:${KOKORO_PORT}/voices`, null, 3000);
      return res.json(data);
    }
  } catch {
    // use fallback list
  }
  res.json({ voices: FALLBACK_VOICES });
});

app.post('/api/tts/preview', async (req, res) => {
  try {
    await ensureKokoroDaemon();
    const { voice = 'bm_george', speed = 1.0, text } = req.body || {};
    const sampleText =
      text ||
      'Modern stealth aircraft rely on low radar cross section and real time sensor fusion to dominate contested skies.';
    const previewDir = path.join(DATA_DIR, 'previews');
    fs.mkdirSync(previewDir, { recursive: true });
    const filename = `preview-${voice}-${Date.now()}.wav`;
    const outWav = path.join(previewDir, filename);
    const meta = await httpJson('POST', `http://127.0.0.1:${KOKORO_PORT}/synthesize`, {
      text: sampleText,
      voice,
      speed: Number(speed) || 1.0,
      outWav,
    });
    res.json({ ok: true, audioUrl: `/media/previews/${filename}`, ...meta });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Projects CRUD
app.get('/api/projects', (_req, res) => {
  res.json({ projects: listProjects() });
});

app.get('/api/projects/:id', (req, res) => {
  const project = readProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' });
  res.json({ project });
});

app.post('/api/projects', (req, res) => {
  const { title = 'Dự án phân tích quân sự mới', summary = '', defaultVoice = 'bm_george' } = req.body || {};
  const existing = listProjects();
  const num = String(existing.length + 1).padStart(3, '0');
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  const id = `video-${num}-${slug || Date.now()}`;

  const project = {
    id,
    code: `Video ${num}`,
    title,
    summary: summary || 'Phân tích chiến thuật, thông số vũ khí và kịch bản tác chiến.',
    channel: 'Defense Intel · Military Analysis',
    folderPath: `data/projects/${id}`,
    fps: 30,
    width: 1920,
    height: 1080,
    defaultVoice,
    bgmVolume: 0.14,
    parts: [
      {
        id: 'P0',
        label: 'P0 · Hook & Mở đầu',
        packaging: { status: 'review', returns: 0, scores: [] },
        script: { status: 'review', returns: 0, scores: [] },
        voice: { status: 'pending', returns: 0, scores: [] },
        footage: { status: 'pending', returns: 0, scores: [] },
        edit: { status: 'pending', returns: 0, scores: [] },
      },
      {
        id: 'P1',
        label: 'P1 · Phân tích kỹ thuật',
        packaging: { status: 'pending', returns: 0, scores: [] },
        script: { status: 'pending', returns: 0, scores: [] },
        voice: { status: 'pending', returns: 0, scores: [] },
        footage: { status: 'pending', returns: 0, scores: [] },
        edit: { status: 'pending', returns: 0, scores: [] },
      },
    ],
    thumbnails: [
      { id: 't1', label: 'A', status: 'review', returns: 0, score: 9.0, concept: 'Concept A' },
      { id: 't2', label: 'B', status: 'review', returns: 0, score: 9.2, concept: 'Concept B' },
    ],
    scenes: [
      {
        id: `s-${Date.now()}-1`,
        partId: 'P0',
        title: 'Cảnh 0-1 · Mở đầu chương trình',
        type: 'chapter-title',
        durationSec: 5.5,
        transition: 'fade',
        narration: 'In modern warfare, technological superiority decides the battle before the first shot is fired.',
        voice: defaultVoice,
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'PART 00 // DEFENSE BRIEFING',
        headline: title.toUpperCase().slice(0, 42),
        subtext: 'Technical & Strategic Analysis',
        accentColor: '#f59e0b',
      },
      {
        id: `s-${Date.now()}-2`,
        partId: 'P1',
        title: 'Cảnh 1-1 · Bản đồ khu vực tác chiến',
        type: 'tactical-map',
        durationSec: 7.0,
        transition: 'zoom',
        narration: 'Across thousands of kilometers of contested territory, long range precision weapons define the modern battlefield.',
        voice: defaultVoice,
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'THEATER OVERVIEW',
        accentColor: '#f59e0b',
        mapConfig: {
          region: 'indo-pacific',
          focusLabel: 'STRATEGIC ZONE',
          metric: '~1,500 KM',
          metricSub: 'ENGAGEMENT ENVELOPE',
          targetX: 48,
          targetY: 42,
          originX: 25,
          originY: 32,
          rangeRadius: 230,
        },
      },
    ],
    exports: [],
    updatedAt: new Date().toISOString(),
  };

  writeProject(project);
  res.json({ ok: true, project });
});

app.put('/api/projects/:id', (req, res) => {
  const existing = readProject(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy dự án' });
  const updated = { ...existing, ...req.body, id: existing.id };
  writeProject(updated);
  res.json({ ok: true, project: updated });
});

app.delete('/api/projects/:id', (req, res) => {
  const dir = path.join(PROJECTS_DIR, req.params.id);
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  res.json({ ok: true });
});

// Auto-split full script (even 30-min script!) into chapters & scenes
app.post('/api/projects/:id/auto-split', (req, res) => {
  const project = readProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' });

  const { scriptText = '', voice } = req.body || {};
  const blocks = scriptText
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return res.status(400).json({ error: 'Kịch bản trống' });
  }

  const chosenVoice = voice || project.defaultVoice || 'bm_george';
  const sceneTypesCycle = ['tactical-map', 'stat-counter', 'line-chart', 'weapon-compare', 'footage-overlay'];
  const scenes = [];
  const partsMap = new Map();
  let currentPartIdx = 0;
  let sceneInPart = 0;
  let visualIdx = 0;

  for (const block of blocks) {
    const headerMatch = block.match(/^(?:#{1,3}\s*|\[?(?:PART|CHAPTER|PHẦN)\s*\d*[:\-\s]*\]?)(.+)$/i);
    if (headerMatch && block.length < 110) {
      if (scenes.length > 0) currentPartIdx += 1;
      sceneInPart = 1;
      const partId = `P${currentPartIdx}`;
      const cleanTitle = headerMatch[1].trim();
      if (!partsMap.has(partId)) {
        partsMap.set(partId, {
          id: partId,
          label: `${partId} · ${cleanTitle.slice(0, 36)}`,
          packaging: { status: 'locked', returns: 0, scores: [9.5] },
          script: { status: 'locked', returns: 0, scores: [9.5] },
          voice: { status: 'pending', returns: 0, scores: [] },
          footage: { status: 'pending', returns: 0, scores: [] },
          edit: { status: 'pending', returns: 0, scores: [] },
        });
      }
      scenes.push({
        id: `auto-${Date.now()}-${scenes.length + 1}`,
        partId,
        title: `Cảnh ${currentPartIdx}-1 · ${cleanTitle}`,
        type: 'chapter-title',
        durationSec: 4.5,
        transition: 'fade',
        narration: cleanTitle,
        voice: chosenVoice,
        speed: 1.0,
        showSubtitles: true,
        topLabel: `PART 0${currentPartIdx} // BRIEFING`,
        headline: cleanTitle.toUpperCase(),
        subtext: project.title,
        accentColor: '#f59e0b',
      });
      continue;
    }

    const partId = `P${currentPartIdx}`;
    if (!partsMap.has(partId)) {
      partsMap.set(partId, {
        id: partId,
        label: `${partId} · Phần ${currentPartIdx}`,
        packaging: { status: 'locked', returns: 0, scores: [9.5] },
        script: { status: 'locked', returns: 0, scores: [9.5] },
        voice: { status: 'pending', returns: 0, scores: [] },
        footage: { status: 'pending', returns: 0, scores: [] },
        edit: { status: 'pending', returns: 0, scores: [] },
      });
    }

    sceneInPart += 1;
    const wordCount = block.split(/\s+/).length;
    const estDuration = Math.max(4, Math.min(22, Math.round((wordCount / 2.4) * 10) / 10));

    // Heuristic scene type detection from script numbers/keywords
    let type = sceneTypesCycle[visualIdx % sceneTypesCycle.length];
    visualIdx += 1;
    if (/\b(vs|versus|compare|compared|superior|faster than)\b/i.test(block)) {
      type = 'weapon-compare';
    } else if (/\b(map|km|miles|range|sea|strait|border|territory|pacific|europe)\b/i.test(block)) {
      type = 'tactical-map';
    } else if (/\$[\d,.]+|\d+\s*(billion|million|percent|%|mach|tons|units)/i.test(block)) {
      type = 'stat-counter';
    } else if (/\b(growth|surge|years|fleet|production|budget|doubled|trend)\b/i.test(block)) {
      type = 'line-chart';
    }

    // Extract number if stat-counter
    const numMatch = block.match(/(\$?)(\d+(?:,\d+)*)\s*(B|billion|M|million|%|KM|MPH)?/i);
    const extractedNum = numMatch ? Number(numMatch[2].replace(/,/g, '')) : 100;
    const extractedPrefix = numMatch && numMatch[1] ? '$' : '';
    let extractedSuffix = '';
    if (numMatch && numMatch[3]) {
      const u = numMatch[3].toLowerCase();
      extractedSuffix = u === 'billion' ? 'B' : u === 'million' ? 'M' : numMatch[3].toUpperCase();
    }

    scenes.push({
      id: `auto-${Date.now()}-${scenes.length + 1}`,
      partId,
      title: `Cảnh ${currentPartIdx}-${sceneInPart} · ${block.slice(0, 38)}...`,
      type,
      durationSec: estDuration,
      transition: 'fade',
      narration: block,
      voice: chosenVoice,
      speed: 1.0,
      showSubtitles: true,
      topLabel: `${partId} // MILITARY ANALYSIS`,
      headline: block.split(/[.!?]/)[0].slice(0, 48).toUpperCase(),
      accentColor: '#f59e0b',
      counterConfig:
        type === 'stat-counter'
          ? {
              prefix: extractedPrefix,
              startValue: 0,
              endValue: extractedNum || 85,
              suffix: extractedSuffix || '+',
              caption: block.split(/[.!?]/)[0].slice(0, 64).toUpperCase(),
              badgeText: 'KEY FIGURE',
            }
          : undefined,
    });
  }

  project.scenes = scenes;
  project.parts = Array.from(partsMap.values());
  writeProject(project);
  res.json({ ok: true, project, sceneCount: scenes.length });
});

// Synthesize single scene via Kokoro
app.post('/api/projects/:id/scenes/:sceneId/tts', async (req, res) => {
  try {
    const project = readProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' });
    const scene = project.scenes.find((s) => s.id === req.params.sceneId);
    if (!scene) return res.status(404).json({ error: 'Không tìm thấy cảnh' });

    await ensureKokoroDaemon();

    const text = (req.body?.narration ?? scene.narration ?? '').trim();
    const voice = req.body?.voice || scene.voice || project.defaultVoice || 'bm_george';
    const speed = Number(req.body?.speed || scene.speed || 1.0);
    if (!text) return res.status(400).json({ error: 'Cảnh chưa có lời thoại (narration)' });

    const audioDir = path.join(PROJECTS_DIR, project.id, 'audio');
    fs.mkdirSync(audioDir, { recursive: true });
    const wavName = `${scene.id}-${Date.now()}.wav`;
    const outWav = path.join(audioDir, wavName);
    const outMeta = path.join(audioDir, `${scene.id}.json`);

    const meta = await httpJson('POST', `http://127.0.0.1:${KOKORO_PORT}/synthesize`, {
      text,
      voice,
      speed,
      outWav,
      outMeta,
    });

    scene.narration = text;
    scene.voice = voice;
    scene.speed = speed;
    scene.audioUrl = `/media/projects/${project.id}/audio/${wavName}`;
    scene.durationSec = Math.max(2.5, Math.round((meta.duration + 0.4) * 10) / 10);
    scene.words = meta.words || [];

    writeProject(project);
    res.json({ ok: true, scene, project, meta });
  } catch (err) {
    console.error('[TTS Error]', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Batch synthesize ALL scenes in a project (or specific part) via Kokoro
app.post('/api/projects/:id/tts-all', async (req, res) => {
  const project = readProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' });

  const { partId } = req.body || {};
  const job = createJob('tts-all', project.id);
  res.json({ ok: true, jobId: job.id });

  (async () => {
    try {
      job.message = 'Đang khởi động Kokoro-82M TTS...';
      await ensureKokoroDaemon();

      const targetScenes = partId
        ? project.scenes.filter((s) => s.partId === partId)
        : project.scenes;

      const audioDir = path.join(PROJECTS_DIR, project.id, 'audio');
      fs.mkdirSync(audioDir, { recursive: true });

      for (let i = 0; i < targetScenes.length; i++) {
        const scene = targetScenes[i];
        const text = (scene.narration || '').trim();
        if (!text) continue;
        job.message = `Đang tạo giọng Kokoro cảnh ${i + 1}/${targetScenes.length}: ${scene.title}`;
        job.progress = Math.round((i / targetScenes.length) * 100);

        const wavName = `${scene.id}-${Date.now()}.wav`;
        const outWav = path.join(audioDir, wavName);
        const outMeta = path.join(audioDir, `${scene.id}.json`);

        const meta = await httpJson('POST', `http://127.0.0.1:${KOKORO_PORT}/synthesize`, {
          text,
          voice: scene.voice || project.defaultVoice || 'bm_george',
          speed: Number(scene.speed || 1.0),
          outWav,
          outMeta,
        });

        scene.audioUrl = `/media/projects/${project.id}/audio/${wavName}`;
        scene.durationSec = Math.max(2.5, Math.round((meta.duration + 0.4) * 10) / 10);
        scene.words = meta.words || [];
        writeProject(project);
      }

      // Mark voice stage as locked for generated parts
      for (const part of project.parts) {
        if (!partId || part.id === partId) {
          part.voice = { status: 'locked', returns: 0, scores: [9.6] };
        }
      }
      writeProject(project);

      job.status = 'done';
      job.progress = 100;
      job.message = `Đã tạo xong giọng Kokoro cho ${targetScenes.length} cảnh!`;
      job.result = { project };
    } catch (err) {
      job.status = 'error';
      job.error = err.message;
      job.message = `Lỗi Kokoro TTS: ${err.message}`;
    }
  })();
});

// Media upload per project
const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const dir = path.join(PROJECTS_DIR, req.params.id, 'assets');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });

app.post('/api/projects/:id/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Không có file được tải lên' });
  const ext = path.extname(req.file.filename).toLowerCase();
  let kind = 'other';
  if (['.mp4', '.mov', '.webm', '.mkv'].includes(ext)) kind = 'video';
  else if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) kind = 'image';
  else if (['.mp3', '.wav', '.m4a', '.ogg'].includes(ext)) kind = 'audio';

  res.json({
    ok: true,
    asset: {
      filename: req.file.filename,
      url: `/media/projects/${req.params.id}/assets/${req.file.filename}`,
      kind,
      sizeMb: Math.round((req.file.size / (1024 * 1024)) * 100) / 100,
    },
  });
});

app.get('/api/projects/:id/assets', (req, res) => {
  const dir = path.join(PROJECTS_DIR, req.params.id, 'assets');
  if (!fs.existsSync(dir)) return res.json({ assets: [] });
  const files = fs.readdirSync(dir).map((filename) => {
    const stat = fs.statSync(path.join(dir, filename));
    const ext = path.extname(filename).toLowerCase();
    let kind = 'other';
    if (['.mp4', '.mov', '.webm', '.mkv'].includes(ext)) kind = 'video';
    else if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) kind = 'image';
    else if (['.mp3', '.wav', '.m4a', '.ogg'].includes(ext)) kind = 'audio';
    return {
      filename,
      url: `/media/projects/${req.params.id}/assets/${filename}`,
      kind,
      sizeMb: Math.round((stat.size / (1024 * 1024)) * 100) / 100,
    };
  });
  res.json({ assets: files });
});

// Real MP4 Render via Remotion
app.post('/api/projects/:id/render', (req, res) => {
  const project = readProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Không tìm thấy dự án' });

  const { partId } = req.body || {};
  const job = createJob('render', project.id);
  res.json({ ok: true, jobId: job.id });

  (async () => {
    try {
      const renderProject = partId
        ? { ...project, scenes: project.scenes.filter((s) => s.partId === partId) }
        : project;

      if (!renderProject.scenes.length) {
        throw new Error('Không có cảnh nào để xuất video');
      }

      job.message = 'Đang đóng gói bộ đồ họa Remotion...';
      const serveUrl = await getRemotionBundle((p) => {
        job.progress = Math.round(p * 0.2);
        job.message = `Đang đóng gói Remotion (${p}%)...`;
      });

      const { selectComposition, renderMedia } = require('@remotion/renderer');
      const inputProps = {
        project: renderProject,
        assetBaseUrl: `http://127.0.0.1:${PORT}`,
      };

      job.message = 'Đang tính toán khung hình & âm thanh...';
      const composition = await selectComposition({
        serveUrl,
        id: 'MilitaryVideo',
        inputProps,
      });

      const exportsDir = path.join(PROJECTS_DIR, project.id, 'exports');
      fs.mkdirSync(exportsDir, { recursive: true });
      const suffix = partId ? `-${partId}` : '-full';
      const filename = `${project.id}${suffix}-${Date.now()}.mp4`;
      const outputLocation = path.join(exportsDir, filename);

      await renderMedia({
        composition,
        serveUrl,
        codec: 'h264',
        outputLocation,
        inputProps,
        onProgress: ({ progress }) => {
          job.progress = 20 + Math.round(progress * 80);
          job.message = `Đang xuất MP4 (${Math.round(progress * 100)}%)...`;
        },
      });

      const stat = fs.statSync(outputLocation);
      const record = {
        filename,
        url: `/media/projects/${project.id}/exports/${filename}`,
        createdAt: new Date().toISOString(),
        sizeMb: Math.round((stat.size / (1024 * 1024)) * 100) / 100,
      };

      const fresh = readProject(project.id) || project;
      fresh.exports = [record, ...(fresh.exports || [])].slice(0, 12);
      writeProject(fresh);

      job.status = 'done';
      job.progress = 100;
      job.message = `Xuất video thành công: ${filename} (${record.sizeMb} MB)`;
      job.result = { exportRecord: record, project: fresh };
    } catch (err) {
      console.error('[Render Error]', err);
      job.status = 'error';
      job.error = err.message;
      job.message = `Lỗi xuất video: ${err.message}`;
    }
  })();
});

// Job status polling
app.get('/api/jobs/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Không tìm thấy tác vụ' });
  res.json({ job });
});

// ==================== Unified Skills Hub & Master 5-Agent Pipeline ====================
app.get('/api/hub/status', (_req, res) => {
  const hub = orchestrator.getDefenseHubStatus();
  const settings = orchestrator.sanitizeSettingsForClient(orchestrator.loadSettings());
  res.json({ ok: true, hub, settings });
});

app.get('/api/settings', (_req, res) => {
  res.json({ ok: true, settings: orchestrator.sanitizeSettingsForClient(orchestrator.loadSettings()) });
});

app.put('/api/settings', (req, res) => {
  const saved = orchestrator.saveSettings(req.body || {});
  res.json({ ok: true, settings: orchestrator.sanitizeSettingsForClient(saved) });
});

app.post('/api/pipeline/start', (req, res) => {
  const {
    mode = 'from-idea',
    ideaId,
    episodeSlug,
    customTopic,
    voice = 'bm_george',
    voiceScope = 'p0',
    autoRenderMp4 = true,
  } = req.body || {};

  const run = orchestrator.startMasterPipeline({
    mode,
    ideaId,
    episodeSlug,
    customTopic,
    voice,
    voiceScope,
    autoRenderMp4,
    deps: {
      venvPython: VENV_PYTHON,
      projectsDir: PROJECTS_DIR,
      readProject,
      writeProject,
      listProjects,
      ensureKokoroDaemon,
      httpJson,
      kokoroPort: KOKORO_PORT,
      getRemotionBundle,
      port: PORT,
    },
  });

  res.json({ ok: true, run });
});

app.get('/api/pipeline/runs', (_req, res) => {
  res.json({ ok: true, runs: orchestrator.listPipelineRuns() });
});

app.get('/api/pipeline/runs/:runId', (req, res) => {
  const run = orchestrator.getPipelineRun(req.params.runId);
  if (!run) return res.status(404).json({ error: 'Không tìm thấy phiên chạy AI' });
  res.json({ ok: true, run });
});

// Serve built SPA frontend in production mode (and map /van-phong.html to SPA!)
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get(['/', '/van-phong.html', '/van-phong', '/studio', '/studio/*', '/pipeline', '/voices', '/settings'], (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', () => {
  console.log(`\n=======================================================`);
  console.log(`  XƯỞNG VIDEO QUÂN SỰ AI — SERVER ĐÃ SẴN SÀNG`);
  console.log(`  Văn phòng:  http://localhost:${PORT}/van-phong.html`);
  console.log(`  Xưởng dựng: http://localhost:${PORT}/studio`);
  console.log(`=======================================================\n`);
});

process.on('SIGINT', () => {
  if (kokoroProc) kokoroProc.kill();
  process.exit(0);
});
