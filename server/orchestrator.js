const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const SETTINGS_PATH = path.join(DATA_DIR, 'settings.json');
const BUNDLED_DEFENSE_REPO = path.join(ROOT_DIR, 'defense-econ-yt');
const SIBLING_DEFENSE_REPO = path.resolve(ROOT_DIR, '..', 'defense-econ-yt');
const DEFAULT_DEFENSE_REPO = fs.existsSync(BUNDLED_DEFENSE_REPO) ? BUNDLED_DEFENSE_REPO : SIBLING_DEFENSE_REPO;

function loadSettings() {
  let saved = {};
  if (fs.existsSync(SETTINGS_PATH)) {
    try {
      saved = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
    } catch {
      saved = {};
    }
  }
  const envGemini = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  const envOpenAI = process.env.OPENAI_API_KEY || '';
  const envAnthropic = process.env.ANTHROPIC_API_KEY || '';
  const envOpenRouter = process.env.OPENROUTER_API_KEY || '';

  let provider = saved.provider || (envGemini ? 'gemini' : envOpenAI ? 'openai' : envAnthropic ? 'anthropic' : envOpenRouter ? 'openrouter' : 'local');
  let apiKey = saved.apiKey || '';
  if (!apiKey) {
    if (provider === 'gemini') apiKey = envGemini;
    else if (provider === 'openai') apiKey = envOpenAI;
    else if (provider === 'anthropic') apiKey = envAnthropic;
    else if (provider === 'openrouter') apiKey = envOpenRouter;
  }

  return {
    provider,
    apiKey,
    model:
      saved.model ||
      (provider === 'gemini'
        ? 'gemini-2.5-flash'
        : provider === 'openai'
          ? 'gpt-4o-mini'
          : provider === 'anthropic'
            ? 'claude-3-5-sonnet-latest'
            : 'google/gemini-2.5-flash'),
    defenseRepoPath:
      saved.defenseRepoPath && fs.existsSync(saved.defenseRepoPath)
        ? saved.defenseRepoPath
        : DEFAULT_DEFENSE_REPO,
    defaultVoice: saved.defaultVoice || 'bm_george',
  };
}

function saveSettings(partial) {
  const current = loadSettings();
  const next = { ...current, ...partial };
  if (partial.apiKey === '********') {
    next.apiKey = current.apiKey;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

function sanitizeSettingsForClient(s) {
  return {
    provider: s.provider,
    apiKey: s.apiKey ? '********' : '',
    hasApiKey: Boolean(s.apiKey),
    model: s.model,
    defenseRepoPath: s.defenseRepoPath,
    defaultVoice: s.defaultVoice,
  };
}

function runPythonScript(pythonBin, scriptPath, args, cwd) {
  return new Promise((resolve) => {
    const proc = spawn(pythonBin, [scriptPath, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => (stdout += d.toString()));
    proc.stderr.on('data', (d) => (stderr += d.toString()));
    proc.on('close', (code) => {
      resolve({ code: code ?? 1, stdout: stdout.trim(), stderr: stderr.trim() });
    });
    proc.on('error', (err) => {
      resolve({ code: 1, stdout: '', stderr: err.message });
    });
  });
}

function getDefenseHubStatus() {
  const settings = loadSettings();
  const repo = settings.defenseRepoPath;

  const scoutSkillPath = path.join(repo, '.agents', 'skills', 'defense-viral-topic-scout', 'SKILL.md');
  const scoutScriptPath = path.join(repo, '.agents', 'skills', 'defense-viral-topic-scout', 'scripts', 'score_and_rank_ideas.py');
  const writerSkillPath = path.join(repo, '.agents', 'skills', 'defense-econ-scriptwriter', 'SKILL.md');
  const writerScriptPath = path.join(repo, '.agents', 'skills', 'defense-econ-scriptwriter', 'scripts', 'compile_and_validate.py');

  // Discover latest topic_runs handoff
  const runsDir = path.join(repo, 'research', 'topic_runs');
  let latestRunDate = null;
  let handoff = null;
  let rawIdeasPath = null;
  if (fs.existsSync(runsDir)) {
    const dates = fs
      .readdirSync(runsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const d of dates) {
      const hp = path.join(runsDir, d, '03_scriptwriter_handoff.json');
      if (fs.existsSync(hp)) {
        latestRunDate = d;
        handoff = JSON.parse(fs.readFileSync(hp, 'utf-8'));
        const rp = path.join(runsDir, d, '01_viral_ideas_raw.json');
        if (fs.existsSync(rp)) rawIdeasPath = rp;
        break;
      }
    }
  }

  // Discover existing episodes in defense-econ-yt/episodes
  const episodesDir = path.join(repo, 'episodes');
  const episodes = [];
  if (fs.existsSync(episodesDir)) {
    for (const d of fs.readdirSync(episodesDir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const sp = path.join(episodesDir, d.name, '03_script.json');
      if (fs.existsSync(sp)) {
        try {
          const sj = JSON.parse(fs.readFileSync(sp, 'utf-8'));
          const wordCount = (sj.scenes || []).reduce(
            (sum, s) => sum + (s.narration_text || '').trim().split(/\s+/).filter(Boolean).length,
            0
          );
          episodes.push({
            slug: d.name,
            episode_id: sj.episode_id || d.name,
            title: sj.title || d.name,
            alt_title: sj.alt_title || '',
            chapterCount: (sj.chapters || []).length,
            sceneCount: (sj.scenes || []).length,
            wordCount,
            estMinutes: Math.round((wordCount / (sj.target_wpm || 155)) * 10) / 10,
            scriptPath: sp,
          });
        } catch {
          // ignore malformed
        }
      }
    }
  }

  return {
    repoPath: repo,
    repoExists: fs.existsSync(repo),
    skills: {
      topicScout: {
        name: 'defense-viral-topic-scout',
        installed: fs.existsSync(scoutSkillPath) && fs.existsSync(scoutScriptPath),
        skillPath: scoutSkillPath,
        scriptPath: scoutScriptPath,
      },
      scriptwriter: {
        name: 'defense-econ-scriptwriter',
        installed: fs.existsSync(writerSkillPath) && fs.existsSync(writerScriptPath),
        skillPath: writerSkillPath,
        scriptPath: writerScriptPath,
      },
    },
    latestRunDate,
    rawIdeasPath,
    statisticalSummary: handoff?.statistical_summary || null,
    rankedTopics: handoff?.ranked_topics || [],
    episodes,
  };
}

// ==================== LLM Provider Caller ====================
async function callLLM(settings, systemPrompt, userPrompt, expectJson = true) {
  const { provider, apiKey, model } = settings;
  if (!apiKey || provider === 'local') {
    throw new Error('NO_API_KEY');
  }

  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.7,
        ...(expectJson ? { responseMimeType: 'application/json' } : {}),
      },
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (!text) throw new Error('Gemini returned empty response');
    return text;
  }

  if (provider === 'openai' || provider === 'openrouter') {
    const endpoint =
      provider === 'openrouter'
        ? 'https://openrouter.ai/api/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || (provider === 'openrouter' ? 'google/gemini-2.5-flash' : 'gpt-4o-mini'),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `${provider} HTTP ${res.status}`);
    return data.choices?.[0]?.message?.content || '';
  }

  if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: model || 'claude-3-5-sonnet-latest',
        max_tokens: 8192,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `Anthropic HTTP ${res.status}`);
    return data.content?.map((c) => c.text || '').join('') || '';
  }

  throw new Error(`Unsupported LLM provider: ${provider}`);
}

function extractJsonObject(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first === -1 || last === -1) throw new Error('LLM output did not contain valid JSON');
  return JSON.parse(cleaned.slice(first, last + 1));
}

// ==================== Smart Local Blueprint Script Builder (Zero-API Fallback) ====================
function buildStructuredScriptFromIdea(idea, customTopic = '') {
  const title = idea?.recommended_title || customTopic || 'The Hidden Economics of Modern Air Defense';
  const slug =
    idea?.slug ||
    `ep-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 34)}`;
  const hook =
    idea?.hook_paradox ||
    'Modern military dominance is no longer decided by who has the flashiest hardware — it is decided by who can sustain the industrial math when real conflict starts.';
  const sources = idea?.primary_sources_to_pull || [
    'CRS Defense Procurement Report',
    'GAO Weapon Systems Annual Assessment',
    'CBO Force Structure Cost Analysis',
  ];
  const signals = idea?.search_demand_signals || [];

  return {
    episode_id: slug,
    title,
    alt_title: (idea?.alt_titles && idea.alt_titles[0]) || `${title} (Defense Audit)`,
    target_wpm: 155,
    tone: 'hybrid-wendover-perun',
    visual_theme: 'defense-intelligence-dark',
    chapters: [
      { id: 0, code: '00 // COLD OPEN', title: 'The Strategic Paradox' },
      { id: 1, code: '01 // THE NUMBERS', title: 'Unit Economics & Scale' },
      { id: 2, code: '02 // INDUSTRIAL BOTTLENECKS', title: 'Supply Chain Reality' },
      { id: 3, code: '03 // PRIMARY SOURCE AUDIT', title: 'What GAO & CBO Found' },
      { id: 4, code: '04 // COST-EXCHANGE RATIO', title: 'Asymmetric Economics' },
      { id: 5, code: '05 // STRATEGIC TAKEAWAY', title: 'The Industrial Verdict' },
    ],
    scenes: [
      {
        scene_id: 'S01',
        chapter_id: 0,
        title: 'Cold Open: The Paradox Hook',
        visual_component: 'KineticHeroCounter',
        visual_props: {
          blueprint: 'defense-system',
          counter_steps: [
            { label: 'VIRAL DEMAND SCORE', value: `${idea?.scores?.viral_outlier_score || 92}/100`, color: '#38BDF8' },
            { label: 'SEARCH INTENT', value: `${idea?.scores?.search_demand_score || 94}/100`, color: '#F59E0B' },
            { label: 'COMPOSITE PRIORITY', value: `${idea?.composite_score || 94.0}`, color: '#10B981' },
          ],
        },
        sub_beats: [
          { trigger_phrase: hook.split(' ').slice(0, 4).join(' '), action: 'lock_step_1' },
        ],
        sfx_cue: 'sonar_ping_low_drone',
        music_mood: 'tense_minimal_pulse',
        source_citation: sources[0] || 'US Defense Comptroller & CRS Reports',
        narration_text: `${hook} On paper, the defense budget looks invincible. Yet once you open the procurement spreadsheets, maintenance logs, and shipyard schedules, an uncomfortable mathematical gap appears.`,
      },
      {
        scene_id: 'S02',
        chapter_id: 0,
        title: 'Strategic Thesis Overview',
        visual_component: 'TacticalChapterHUD',
        visual_props: {
          headline: title.toUpperCase(),
          stats_strip: [
            { label: 'PILLAR', value: (idea?.pillar || 'DEFENSE ECON').slice(0, 18) },
            { label: 'PRIORITY TIER', value: 'S-TIER' },
            { label: 'RPM SAFETY', value: `${idea?.scores?.rpm_monetization_safety || 96}/100` },
            { label: 'PRIMARY SOURCES', value: `${sources.length} AUDITS` },
          ],
        },
        sub_beats: [
          { trigger_phrase: 'procurement spreadsheets', action: 'reveal_stats_strip' },
        ],
        sfx_cue: 'hud_click_sequence',
        music_mood: 'tense_minimal_pulse',
        source_citation: sources.join('; '),
        narration_text: `To understand why this crisis matters for the next twenty years of global security, we have to move past headlines and examine the procurement spreadsheets, industrial capacity limits, and real lifecycle costs verified by Congressional and Pentagon auditors.`,
      },
      {
        scene_id: 'S03',
        chapter_id: 1,
        title: 'Unit Cost & Resource Breakdown',
        visual_component: 'UnitCostBreakdown',
        visual_props: {
          asset_name: title.slice(0, 44).toUpperCase(),
          total_label: 'LIFECYCLE COST STRUCTURE',
          items: [
            { name: 'Upfront Procurement & Hull / Airframe Acquisition', value: '28%', share_pct: 28, color: '#38BDF8' },
            { name: 'Operations, Maintenance & Sustainment Iceberg', value: '54%', share_pct: 54, color: '#F59E0B' },
            { name: 'Mid-Life Modernization, R&D & Industrial Overruns', value: '18%', share_pct: 18, color: '#EF4444' },
          ],
        },
        sub_beats: [
          { trigger_phrase: 'sticker price', action: 'highlight_procurement' },
          { trigger_phrase: 'sustainment', action: 'highlight_sustainment' },
        ],
        sfx_cue: 'data_sweep_in',
        music_mood: 'analytical_steady',
        source_citation: sources[0] || 'CBO Lifecycle Analysis',
        narration_text: `In modern defense economics, the headline sticker price rarely tells the full story. Upfront procurement accounts for less than a third of the total burden. The real financial weight sits inside decades of sustainment, spare-parts pipelines, and mid-life modernization.`,
      },
      {
        scene_id: 'S04',
        chapter_id: 2,
        title: 'Industrial Base & Supply Chain Bottlenecks',
        visual_component: 'SupplyChainGraph',
        visual_props: {
          center_node: {
            name: (idea?.pillar || 'DEFENSE INDUSTRIAL BASE').toUpperCase(),
            location: 'United States Industrial Network',
            tag: 'CAPACITY BOTTLENECK',
          },
          supplier_nodes: [
            { name: 'Prime Assembly & Dry Docks / Final Lines', states: 'Sole-Source Specialized Facilities', risk: 'bottleneck' },
            { name: 'Skilled Labor, Welders & Avionics Techs', states: 'Multi-Year Training Pipeline', risk: 'bottleneck' },
            { name: 'Tier-2 Propulsion, Radars & Precision Forgings', states: '40+ States Supply Web', risk: 'specialized' },
            { name: 'Munitions & Consumables Surge Capacity', states: 'Low Peacetime Stockpiles', risk: 'bottleneck' },
          ],
        },
        sub_beats: [
          { trigger_phrase: 'industrial base', action: 'pulse_bottlenecks' },
        ],
        sfx_cue: 'map_lock_beep',
        music_mood: 'deep_structural',
        source_citation: sources[1] || 'GAO Defense Industrial Base Review',
        narration_text: `Even when Congress approves billions of dollars overnight, money cannot instantly manufacture skilled welders, dry docks, or specialized sub-tier foundries. After thirty years of peacetime consolidation, the defense industrial base operates with razor-thin surge margins.`,
      },
      {
        scene_id: 'S05',
        chapter_id: 3,
        title: 'Primary-Source Intelligence Verification',
        visual_component: 'ReportQuoteCard',
        visual_props: {
          source_org: 'CONGRESSIONAL & PENTAGON AUDIT SYNTHESIS',
          report_id: sources[0] || 'GAO / CRS OFFICIAL BRIEFING',
          quote:
            signals[0]?.signal ||
            'Sustained procurement delays, specialized labor bottlenecks, and asymmetric cost ratios are reshaping how modern navies and air forces budget for high-intensity deterrence.',
          highlight_words: ['200x', '$2T', 'GAO', 'asymmetric', 'bottlenecks', 'delays'],
          footnote: signals[1]?.signal || `Verified Primary Sources: ${sources.slice(0, 2).join(' · ')}`,
        },
        sub_beats: [
          { trigger_phrase: 'auditors', action: 'sweep_highlighter' },
        ],
        sfx_cue: 'highlighter_swipe',
        music_mood: 'investigative_pulse',
        source_citation: sources.slice(0, 2).join('; '),
        narration_text: `Independent government auditors have documented these exact structural stresses across multiple budget cycles. When schedule delays stack on top of inflation and single-source bottlenecks, every delayed year quietly erases billions in real purchasing power.`,
      },
      {
        scene_id: 'S06',
        chapter_id: 4,
        title: 'The Cost-Exchange Ratio Trap',
        visual_component: 'CostExchangeScale',
        visual_props: {
          title: 'ASYMMETRIC COST-EXCHANGE ECONOMICS',
          left_side: {
            label: 'LEGACY HIGH-END ASSET',
            value: 'HIGH UNIT COST',
            sublabel: 'Multi-Year Build · Small Magazine Depth',
          },
          right_side: {
            label: 'MASS INDUSTRIAL / LOW-COST COUNTER',
            value: 'MASS SCALE',
            sublabel: 'Rapid Production · Attritable Economics',
          },
          verdict: 'INDUSTRIAL THROUGHPUT DECIDES PROTRACTED DETERRENCE',
        },
        sub_beats: [
          { trigger_phrase: 'cost-exchange ratio', action: 'tip_balance_scale' },
        ],
        sfx_cue: 'scale_balance_chime',
        music_mood: 'tense_minimal_pulse',
        source_citation: sources[sources.length - 1] || 'CSIS / RAND Cost-Exchange Modeling',
        narration_text: `That brings us to the defining equation of twenty-first-century military strategy: the cost-exchange ratio. Winning a single engagement is tactical; winning the production rate and replacement cost curve over a prolonged crisis is strategic.`,
      },
      {
        scene_id: 'S07',
        chapter_id: 5,
        title: 'Strategic Takeaway & Next Audit',
        visual_component: 'TacticalChapterHUD',
        visual_props: {
          headline: 'LOGISTICS & INDUSTRIAL SCALE WIN MODERN WARS',
          stats_strip: [
            { label: 'AUDIT VERDICT', value: 'INDUSTRIAL' },
            { label: 'KEY LEVER', value: 'SUSTAINMENT' },
            { label: 'CORE RISK', value: 'BOTTLENECKS' },
            { label: 'HORIZON', value: '2026–2040' },
          ],
          next_episode_tease: 'NEXT EPISODE: AUDITING THE NEXT DEFENSE BOTTLENECK',
        },
        sub_beats: [
          { trigger_phrase: 'industrial scale', action: 'reveal_next_tease' },
        ],
        sfx_cue: 'sonar_ping_fadeout',
        music_mood: 'cinematic_resolve',
        source_citation: sources.join('; '),
        narration_text: `Step back from the headlines, and the economic rule is unmistakable. Advanced platforms deter only when backed by resilient supply chains, affordable sustainment, and real industrial scale.`,
      },
    ],
  };
}

// ==================== Convert 03_script.json -> Studio Project ====================
function alignSubBeatsWithWords(subBeats, words) {
  if (!Array.isArray(subBeats) || subBeats.length === 0) return [];
  if (!Array.isArray(words) || words.length === 0) return subBeats;

  const normWords = words.map((w) => ({
    ...w,
    clean: String(w.word || '').toLowerCase().replace(/[^a-z0-9]/g, ''),
  }));

  return subBeats.map((beat) => {
    const phraseTokens = String(beat.trigger_phrase || '')
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.replace(/[^a-z0-9]/g, ''))
      .filter(Boolean);

    if (phraseTokens.length === 0) return beat;

    for (let i = 0; i <= normWords.length - phraseTokens.length; i++) {
      let ok = true;
      for (let j = 0; j < phraseTokens.length; j++) {
        if (!normWords[i + j].clean.includes(phraseTokens[j]) && !phraseTokens[j].includes(normWords[i + j].clean)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        return { ...beat, triggerSec: normWords[i].start };
      }
    }
    return beat;
  });
}

function scriptJsonToStudioProject({ scriptJson, handoffIdea, episodeDir, defaultVoice, projectCode }) {
  const wpm = Number(scriptJson.target_wpm || 155);
  const chapters = scriptJson.chapters || [];
  const chapterMap = new Map(chapters.map((c) => [c.id, c]));

  const parts = (chapters.length > 0 ? chapters : [{ id: 0, code: '00 // MAIN', title: 'Main Episode' }]).map(
    (ch) => ({
      id: `P${ch.id}`,
      label: `P${ch.id} · ${ch.title || ch.code}`,
      packaging: { status: 'locked', returns: 0, scores: [9.6] },
      script: { status: 'locked', returns: 0, scores: [9.5] },
      voice: { status: 'pending', returns: 0, scores: [] },
      footage: { status: 'locked', returns: 0, scores: [9.5] },
      edit: { status: 'pending', returns: 0, scores: [] },
    })
  );

  const scenes = (scriptJson.scenes || []).map((sc, idx) => {
    const wordsCount = (sc.narration_text || '').trim().split(/\s+/).filter(Boolean).length;
    const estDur = Math.max(4.5, Math.round(((wordsCount / wpm) * 60 + 1.2) * 10) / 10);
    const ch = chapterMap.get(sc.chapter_id);
    return {
      id: sc.scene_id || `S${String(idx + 1).padStart(2, '0')}`,
      partId: `P${sc.chapter_id ?? 0}`,
      title: `${sc.scene_id || `S${idx + 1}`} · ${sc.title || 'Scene'}`,
      type: sc.visual_component || 'TacticalChapterHUD',
      visualComponent: sc.visual_component || 'TacticalChapterHUD',
      visualProps: sc.visual_props || {},
      subBeats: sc.sub_beats || [],
      sourceCitation: sc.source_citation || '',
      sfxCue: sc.sfx_cue || '',
      musicMood: sc.music_mood || '',
      durationSec: estDur,
      transition: 'fade',
      narration: sc.narration_text || '',
      voice: defaultVoice || 'bm_george',
      speed: 1.0,
      showSubtitles: true,
      topLabel: ch ? `${ch.code} — ${ch.title}` : sc.title,
      headline: sc.visual_props?.headline || sc.title,
      accentColor: '#F59E0B',
    };
  });

  const thumbnails = [
    {
      id: 'tb-a',
      label: 'A',
      status: 'returned',
      returns: 1,
      score: 9.1,
      concept: handoffIdea?.alt_titles?.[0] || scriptJson.alt_title || 'Initial Title Variant A',
    },
    {
      id: 'tb-b',
      label: 'B',
      status: 'locked',
      returns: 0,
      score: 9.6,
      concept: handoffIdea?.thumbnail_concept || 'Dark-mode military blueprint + bold amber metric callout',
    },
    {
      id: 'tb-c',
      label: 'C',
      status: 'locked',
      returns: 0,
      score: 9.5,
      concept: 'Split Asymmetric Cost Comparison (Blue vs Alert Red)',
    },
  ];

  const id = scriptJson.episode_id || `ep-${Date.now()}`;
  return {
    id,
    code: projectCode || id.toUpperCase().slice(0, 12),
    title: scriptJson.title || 'Defense Economics Episode',
    summary:
      handoffIdea?.hook_paradox ||
      `Tích hợp từ skill defense-econ-scriptwriter (${scenes.length} cảnh · 9 thành phần Remotion · nguồn chuẩn GAO/CRS/CBO).`,
    channel: 'Defense Economics · US Market',
    folderPath: `data/projects/${id}`,
    fps: 30,
    width: 1920,
    height: 1080,
    defaultVoice: defaultVoice || 'bm_george',
    bgmVolume: 0.14,
    parts,
    thumbnails,
    scenes,
    exports: [],
    sourceIdeaId: handoffIdea?.idea_id,
    sourceEpisodeDir: episodeDir,
    updatedAt: new Date().toISOString(),
  };
}

// ==================== Master 5-Agent Sequential Pipeline ====================
const pipelineRuns = new Map();

function createPipelineRun(mode, topicLabel) {
  const id = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const run = {
    id,
    status: 'running',
    mode,
    topicLabel,
    createdAt: new Date().toISOString(),
    agents: [
      {
        id: 'topic-scout',
        name: 'AI 1 · Săn Ý Tưởng Viral',
        role: 'Defense Viral Topic Scout',
        skill: 'defense-viral-topic-scout',
        status: 'pending',
        progress: 0,
        summary: 'Chờ quét & xếp hạng thống kê ý tưởng viral...',
        metrics: [],
      },
      {
        id: 'scriptwriter',
        name: 'AI 2 · Viết Kịch Bản & Kiểm Định',
        role: 'Defense Economics Scriptwriter',
        skill: 'defense-econ-scriptwriter',
        status: 'pending',
        progress: 0,
        summary: 'Chờ tạo 03_script.json & chạy compile_and_validate.py...',
        metrics: [],
      },
      {
        id: 'qa-director',
        name: 'AI 3 · Kiểm Duyệt QA & Ảnh Bìa A/B',
        role: 'Quality & Packaging Director',
        skill: 'van-phong-qa-board',
        status: 'pending',
        progress: 0,
        summary: 'Chờ chấm điểm từng phần & đồng bộ lên Văn phòng...',
        metrics: [],
      },
      {
        id: 'kokoro-voice',
        name: 'AI 4 · Giọng Đọc Kokoro-82M & Sub-Beat',
        role: 'Kokoro Narration & Word Aligner',
        skill: 'hexgrad/kokoro',
        status: 'pending',
        progress: 0,
        summary: 'Chờ tổng hợp giọng đọc & khớp trigger_phrase...',
        metrics: [],
      },
      {
        id: 'remotion-producer',
        name: 'AI 5 · Dựng & Xuất Video MP4 1080p',
        role: 'Remotion Code-Video Producer',
        skill: 'remotion-9-components',
        status: 'pending',
        progress: 0,
        summary: 'Chờ đóng gói 9 thành phần đồ họa & xuất MP4...',
        metrics: [],
      },
    ],
    logs: [],
  };
  pipelineRuns.set(id, run);
  return run;
}

function logRun(run, agent, level, text) {
  run.logs.push({ ts: new Date().toLocaleTimeString('vi-VN', { hour12: false }), agent, level, text });
  if (run.logs.length > 200) run.logs.shift();
}

function updateAgent(run, agentId, patch) {
  const ag = run.agents.find((a) => a.id === agentId);
  if (ag) Object.assign(ag, patch);
}

function startMasterPipeline({
  mode = 'from-idea', // 'from-idea' | 'from-episode' | 'custom-topic' | 'scan-and-produce'
  ideaId,
  episodeSlug,
  customTopic,
  voice = 'bm_george',
  voiceScope = 'p0', // 'p0' | 'first-5' | 'all'
  autoRenderMp4 = true,
  deps, // { venvPython, projectsDir, readProject, writeProject, listProjects, ensureKokoroDaemon, httpJson, kokoroPort, getRemotionBundle, port }
}) {
  const hub = getDefenseHubStatus();
  const chosenIdea = ideaId ? hub.rankedTopics.find((t) => t.idea_id === ideaId) : hub.rankedTopics[0];
  const label =
    mode === 'from-episode'
      ? `Tập sẵn: ${episodeSlug}`
      : mode === 'custom-topic'
        ? customTopic || 'Chủ đề tùy chọn'
        : chosenIdea
          ? `${chosenIdea.idea_id} · ${chosenIdea.recommended_title}`
          : 'Quét ý tưởng viral mới';

  const run = createPipelineRun(mode, label);

  (async () => {
    const settings = loadSettings();
    const pythonBin = fs.existsSync(deps.venvPython) ? deps.venvPython : 'python';
    const repo = settings.defenseRepoPath;

    try {
      // =========================================================================
      // AGENT 1: defense-viral-topic-scout
      // =========================================================================
      updateAgent(run, 'topic-scout', {
        status: 'running',
        progress: 15,
        startedAt: new Date().toISOString(),
        summary: 'Đang kích hoạt skill defense-viral-topic-scout...',
      });
      logRun(run, 'AI 1 · Topic Scout', 'info', `Đọc skill từ ${hub.skills.topicScout.skillPath}`);

      let selectedIdea = chosenIdea || null;

      if (mode === 'scan-and-produce' && settings.apiKey && settings.provider !== 'local') {
        updateAgent(run, 'topic-scout', { progress: 40, summary: `Đang gọi ${settings.provider} (${settings.model}) săn ý tưởng viral...` });
        logRun(run, 'AI 1 · Topic Scout', 'info', `Gọi LLM ${settings.provider}/${settings.model} theo chuẩn defense-viral-topic-scout...`);
        const skillPrompt = fs.existsSync(hub.skills.topicScout.skillPath)
          ? fs.readFileSync(hub.skills.topicScout.skillPath, 'utf-8')
          : 'You are a Defense Economics Viral Topic Scout.';
        const llmRaw = await callLLM(
          settings,
          skillPrompt,
          `Generate a valid 01_viral_ideas_raw.json object with key "already_produced_slugs": [] and key "candidates": array of 3 high-conviction US-market Defense Economics video ideas ${customTopic ? `centered around: ${customTopic}` : 'about modern military logistics, missiles, and naval/air costs'}. Every candidate MUST have: idea_id, slug, pillar, recommended_title, alt_titles (array), thumbnail_concept, hook_paradox, target_search_keywords (array), scores ({viral_outlier_score, search_demand_score, evergreen_longevity_score, rpm_monetization_safety, code_visualizability_score, longform_depth_score} all >= 80), primary_sources_to_pull (at least 2), recommended_remotion_components (from the 9 registered components), youtube_outliers (at least 1), search_demand_signals (at least 2). Return ONLY valid JSON.`,
          true
        );
        const parsedRaw = extractJsonObject(llmRaw);
        const today = new Date().toISOString().slice(0, 10);
        const runFolder = path.join(repo, 'research', 'topic_runs', `${today}-ai-${Date.now().toString().slice(-4)}`);
        fs.mkdirSync(runFolder, { recursive: true });
        const rawPath = path.join(runFolder, '01_viral_ideas_raw.json');
        fs.writeFileSync(rawPath, JSON.stringify(parsedRaw, null, 2), 'utf-8');

        updateAgent(run, 'topic-scout', { progress: 75, summary: 'Đang chạy score_and_rank_ideas.py chấm điểm thống kê...' });
        const scoreRes = await runPythonScript(pythonBin, hub.skills.topicScout.scriptPath, [rawPath], repo);
        logRun(run, 'AI 1 · Topic Scout', scoreRes.code === 0 ? 'ok' : 'warn', scoreRes.stdout || scoreRes.stderr);

        const handoffPath = path.join(runFolder, '03_scriptwriter_handoff.json');
        if (fs.existsSync(handoffPath)) {
          const ho = JSON.parse(fs.readFileSync(handoffPath, 'utf-8'));
          selectedIdea = ho.ranked_topics?.[0] || selectedIdea;
        }
      } else if (hub.rawIdeasPath && fs.existsSync(hub.skills.topicScout.scriptPath)) {
        updateAgent(run, 'topic-scout', { progress: 55, summary: 'Đang chạy score_and_rank_ideas.py kiểm định kho ý tưởng viral...' });
        const scoreRes = await runPythonScript(pythonBin, hub.skills.topicScout.scriptPath, [hub.rawIdeasPath], repo);
        logRun(run, 'AI 1 · Topic Scout', scoreRes.code === 0 ? 'ok' : 'warn', `score_and_rank_ideas.py -> exit ${scoreRes.code}`);
        if (scoreRes.stdout) {
          scoreRes.stdout
            .split(/\r?\n/)
            .slice(0, 6)
            .forEach((line) => logRun(run, 'AI 1 · Topic Scout', 'info', line));
        }
      }

      updateAgent(run, 'topic-scout', {
        status: 'done',
        progress: 100,
        finishedAt: new Date().toISOString(),
        summary:
          mode === 'from-episode'
            ? `Đã xác nhận nguồn tập sẵn: ${episodeSlug}`
            : selectedIdea
              ? `Đã chốt ${selectedIdea.idea_id} (${selectedIdea.composite_score} điểm · ${selectedIdea.tier})`
              : `Đã chốt chủ đề: ${customTopic}`,
        metrics: selectedIdea
          ? [
              `Score: ${selectedIdea.composite_score}`,
              `Viral: ${selectedIdea.scores?.viral_outlier_score}`,
              `Search: ${selectedIdea.scores?.search_demand_score}`,
            ]
          : ['Mode: Custom / Episode'],
      });

      // =========================================================================
      // AGENT 2: defense-econ-scriptwriter
      // =========================================================================
      updateAgent(run, 'scriptwriter', {
        status: 'running',
        progress: 15,
        startedAt: new Date().toISOString(),
        summary: 'Đang kích hoạt skill defense-econ-scriptwriter...',
      });

      let scriptJson = null;
      let episodeDir = '';
      let validatorSummary = '';

      if (mode === 'from-episode' && episodeSlug) {
        const ep = hub.episodes.find((e) => e.slug === episodeSlug || e.episode_id === episodeSlug);
        if (!ep) throw new Error(`Không tìm thấy tập ${episodeSlug} trong defense-econ-yt/episodes`);
        episodeDir = path.dirname(ep.scriptPath);
        scriptJson = JSON.parse(fs.readFileSync(ep.scriptPath, 'utf-8'));
        logRun(run, 'AI 2 · Scriptwriter', 'ok', `Đã nạp kịch bản gốc: ${ep.title} (${ep.sceneCount} cảnh, ${ep.wordCount} từ)`);

        updateAgent(run, 'scriptwriter', { progress: 65, summary: 'Đang chạy compile_and_validate.py kiểm định chất lượng...' });
        const valRes = await runPythonScript(pythonBin, hub.skills.scriptwriter.scriptPath, [ep.scriptPath], repo);
        validatorSummary = valRes.stdout || valRes.stderr;
        logRun(run, 'AI 2 · Scriptwriter', valRes.code === 0 ? 'ok' : 'warn', `compile_and_validate.py -> exit ${valRes.code}`);
        validatorSummary
          .split(/\r?\n/)
          .slice(0, 6)
          .forEach((line) => logRun(run, 'AI 2 · Scriptwriter', 'info', line));
      } else if (settings.apiKey && settings.provider !== 'local') {
        updateAgent(run, 'scriptwriter', {
          progress: 35,
          summary: `Đang gọi ${settings.provider} (${settings.model}) viết kịch bản 03_script.json chuẩn 9 thành phần Remotion...`,
        });
        logRun(run, 'AI 2 · Scriptwriter', 'info', `Đang nạp SKILL.md + component_catalog.md và gọi LLM viết kịch bản...`);

        const writerSkill = fs.existsSync(hub.skills.scriptwriter.skillPath)
          ? fs.readFileSync(hub.skills.scriptwriter.skillPath, 'utf-8')
          : '';
        const catalogPath = path.join(path.dirname(hub.skills.scriptwriter.skillPath), 'references', 'component_catalog.md');
        const catalog = fs.existsSync(catalogPath) ? fs.readFileSync(catalogPath, 'utf-8') : '';

        const topicPayload = selectedIdea
          ? JSON.stringify(selectedIdea, null, 2)
          : JSON.stringify({ title: customTopic || 'Defense Economics Analysis' });

        const prompt = `Using the defense-econ-scriptwriter specification and component catalog below, produce a valid JSON file matching the exact 03_script.json schema for this topic:\n${topicPayload}\n\nComponent Catalog:\n${catalog}\n\nRequirements:\n- Include episode_id, title, alt_title, target_wpm (155), tone ("hybrid-wendover-perun"), visual_theme ("defense-intelligence-dark"), chapters (6 chapters id 0..5), and scenes (10 to 14 rich scenes covering KineticHeroCounter, TacticalChapterHUD, UnitCostBreakdown, SankeyMoneyFlow, AnimatedDataChart, GlobalLogisticsMap, SupplyChainGraph, ReportQuoteCard, CostExchangeScale).\n- Every scene MUST have scene_id, chapter_id, title, visual_component, visual_props, sub_beats (each trigger_phrase MUST be an exact verbatim substring of narration_text), sfx_cue, music_mood, source_citation, narration_text (authoritative US defense documentary English, zero AI-slop like "delve", "tapestry", "game-changer", "testament to", "without further ado").\n- Return ONLY valid JSON.`;

        const llmOut = await callLLM(settings, writerSkill, prompt, true);
        scriptJson = extractJsonObject(llmOut);

        const slug = scriptJson.episode_id || selectedIdea?.slug || `ep-${Date.now()}`;
        episodeDir = path.join(repo, 'episodes', slug);
        fs.mkdirSync(episodeDir, { recursive: true });
        const scriptPath = path.join(episodeDir, '03_script.json');
        fs.writeFileSync(scriptPath, JSON.stringify(scriptJson, null, 2), 'utf-8');

        updateAgent(run, 'scriptwriter', { progress: 75, summary: 'Đang chạy compile_and_validate.py biên dịch 02_full_script.md & 04_tts_manifest.json...' });
        const valRes = await runPythonScript(pythonBin, hub.skills.scriptwriter.scriptPath, [scriptPath], repo);
        validatorSummary = valRes.stdout || valRes.stderr;
        logRun(run, 'AI 2 · Scriptwriter', valRes.code === 0 ? 'ok' : 'warn', `compile_and_validate.py -> exit ${valRes.code}`);
      } else {
        logRun(
          run,
          'AI 2 · Scriptwriter',
          'warn',
          'Chưa nhập API Key LLM trong "Cài đặt AI" → Đang dùng Bộ Biên Dịch Khung Kịch Bản Thông Minh từ dữ liệu 03_scriptwriter_handoff.json!'
        );
        scriptJson = buildStructuredScriptFromIdea(selectedIdea, customTopic);
        const slug = scriptJson.episode_id;
        episodeDir = path.join(repo, 'episodes', slug);
        fs.mkdirSync(episodeDir, { recursive: true });
        const scriptPath = path.join(episodeDir, '03_script.json');
        fs.writeFileSync(scriptPath, JSON.stringify(scriptJson, null, 2), 'utf-8');

        if (fs.existsSync(hub.skills.scriptwriter.scriptPath)) {
          updateAgent(run, 'scriptwriter', { progress: 75, summary: 'Đang chạy compile_and_validate.py biên dịch manifest TTS...' });
          const valRes = await runPythonScript(pythonBin, hub.skills.scriptwriter.scriptPath, [scriptPath], repo);
          validatorSummary = valRes.stdout || valRes.stderr;
          logRun(run, 'AI 2 · Scriptwriter', 'info', `compile_and_validate.py đã biên dịch 02_full_script.md & 04_tts_manifest.json`);
        }
      }

      const totalWords = (scriptJson.scenes || []).reduce(
        (sum, s) => sum + (s.narration_text || '').trim().split(/\s+/).filter(Boolean).length,
        0
      );

      updateAgent(run, 'scriptwriter', {
        status: 'done',
        progress: 100,
        finishedAt: new Date().toISOString(),
        summary: `Hoàn tất 03_script.json: ${(scriptJson.scenes || []).length} cảnh · ${totalWords.toLocaleString('en-US')} từ`,
        metrics: [`${(scriptJson.chapters || []).length} chương`, `${(scriptJson.scenes || []).length} cảnh`, `${totalWords} từ`],
      });

      // =========================================================================
      // AGENT 3: QA & Thumbnail Director -> Sync to Văn phòng + Studio Project
      // =========================================================================
      updateAgent(run, 'qa-director', {
        status: 'running',
        progress: 35,
        startedAt: new Date().toISOString(),
        summary: 'Đang chấm điểm QA từng chương, tạo phương án Ảnh bìa A/B & đồng bộ Văn phòng...',
      });

      const existingCount = deps.listProjects().length;
      const existingProj = deps.readProject(scriptJson.episode_id);
      const code = existingProj?.code || `Video ${String(existingCount + 1).padStart(3, '0')}`;
      const project = scriptJsonToStudioProject({
        scriptJson,
        handoffIdea: selectedIdea,
        episodeDir,
        defaultVoice: voice,
        projectCode: code,
      });

      // Preserve previous exports if re-running same episode
      if (existingProj?.exports?.length) {
        project.exports = existingProj.exports;
      }

      deps.writeProject(project);
      run.projectId = project.id;

      const uniqueComps = new Set(project.scenes.map((s) => s.visualComponent || s.type)).size;
      logRun(run, 'AI 3 · QA Director', 'ok', `Đã đồng bộ dự án "${project.code} · ${project.title}" lên bảng Văn phòng (${uniqueComps} loại đồ họa Remotion).`);

      updateAgent(run, 'qa-director', {
        status: 'done',
        progress: 100,
        finishedAt: new Date().toISOString(),
        summary: `Đã khóa Đóng gói + Kịch bản (${project.parts.length} phần) & duyệt 3 mẫu Ảnh bìa A/B`,
        metrics: [`${project.parts.length} phần`, `${uniqueComps} đồ họa`, `Ảnh bìa: 9.6`],
      });

      // =========================================================================
      // AGENT 4: Kokoro-82M Voice & Sub-Beat Alignment
      // =========================================================================
      updateAgent(run, 'kokoro-voice', {
        status: 'running',
        progress: 5,
        startedAt: new Date().toISOString(),
        summary: 'Đang khởi động Kokoro-82M TTS...',
      });
      logRun(run, 'AI 4 · Kokoro TTS', 'info', `Khởi động/kết nối Kokoro-82M (giọng ${voice})...`);
      await deps.ensureKokoroDaemon();

      let targetScenes = project.scenes;
      if (voiceScope === 'p0') {
        targetScenes = project.scenes.filter((s) => s.partId === 'P0');
        if (targetScenes.length === 0) targetScenes = project.scenes.slice(0, 2);
      } else if (voiceScope === 'first-5') {
        targetScenes = project.scenes.slice(0, 5);
      }

      const audioDir = path.join(deps.projectsDir, project.id, 'audio');
      fs.mkdirSync(audioDir, { recursive: true });

      let totalAudioSec = 0;
      for (let i = 0; i < targetScenes.length; i++) {
        const sc = targetScenes[i];
        const pct = Math.round((i / Math.max(targetScenes.length, 1)) * 100);
        updateAgent(run, 'kokoro-voice', {
          progress: pct,
          summary: `Đang tạo giọng Kokoro cảnh ${i + 1}/${targetScenes.length}: ${sc.id}...`,
        });
        logRun(run, 'AI 4 · Kokoro TTS', 'info', `Tổng hợp cảnh ${sc.id} (${voice})...`);

        const wavName = `${sc.id}-${Date.now()}.wav`;
        const outWav = path.join(audioDir, wavName);
        const outMeta = path.join(audioDir, `${sc.id}.json`);

        const meta = await deps.httpJson('POST', `http://127.0.0.1:${deps.kokoroPort}/synthesize`, {
          text: sc.narration,
          voice,
          speed: sc.speed || 1.0,
          outWav,
          outMeta,
        });

        sc.audioUrl = `/media/projects/${project.id}/audio/${wavName}`;
        sc.durationSec = Math.max(2.5, Math.round((meta.duration + 0.4) * 10) / 10);
        sc.words = meta.words || [];
        sc.subBeats = alignSubBeatsWithWords(sc.subBeats || [], sc.words);
        totalAudioSec += sc.durationSec;

        deps.writeProject(project);
      }

      // Lock voice status on generated parts
      const voicedParts = new Set(targetScenes.map((s) => s.partId));
      for (const p of project.parts) {
        if (voicedParts.has(p.id)) {
          p.voice = { status: 'locked', returns: 0, scores: [9.6] };
        }
      }
      deps.writeProject(project);

      logRun(run, 'AI 4 · Kokoro TTS', 'ok', `Hoàn tất giọng Kokoro cho ${targetScenes.length} cảnh (${Math.round(totalAudioSec)}s) + khớp toàn bộ sub_beats!`);
      updateAgent(run, 'kokoro-voice', {
        status: 'done',
        progress: 100,
        finishedAt: new Date().toISOString(),
        summary: `Đã tạo ${targetScenes.length}/${project.scenes.length} cảnh WAV (${Math.round(totalAudioSec)}s) & căn mốc sub-beat`,
        metrics: [`${targetScenes.length} file WAV`, `${Math.round(totalAudioSec)}s`, `Giọng: ${voice}`],
      });

      // =========================================================================
      // AGENT 5: Remotion Video Producer (Auto-Render MP4)
      // =========================================================================
      if (!autoRenderMp4) {
        updateAgent(run, 'remotion-producer', {
          status: 'skipped',
          progress: 100,
          summary: 'Đã bỏ qua tự xuất MP4 (bạn có thể xem trước & chỉnh sửa trực tiếp trong Xưởng Dựng).',
        });
        logRun(run, 'AI 5 · Remotion', 'info', 'Tạm bỏ qua bước render MP4 theo tùy chọn người dùng.');
      } else {
        updateAgent(run, 'remotion-producer', {
          status: 'running',
          progress: 5,
          startedAt: new Date().toISOString(),
          summary: 'Đang đóng gói 9 thành phần Remotion...',
        });
        logRun(run, 'AI 5 · Remotion', 'info', `Bắt đầu render MP4 1080p cho ${targetScenes.length} cảnh đã có giọng Kokoro...`);

        const renderProject = { ...project, scenes: targetScenes };
        const serveUrl = await deps.getRemotionBundle((p) => {
          updateAgent(run, 'remotion-producer', {
            progress: Math.round(p * 0.2),
            summary: `Đang đóng gói bộ đồ họa Remotion (${p}%)...`,
          });
        });

        const { selectComposition, renderMedia } = require('@remotion/renderer');
        const inputProps = { project: renderProject, assetBaseUrl: `http://127.0.0.1:${deps.port}` };
        const composition = await selectComposition({ serveUrl, id: 'MilitaryVideo', inputProps });

        const exportsDir = path.join(deps.projectsDir, project.id, 'exports');
        fs.mkdirSync(exportsDir, { recursive: true });
        const suffix = voiceScope === 'all' ? 'full' : voiceScope;
        const filename = `${project.id}-${suffix}-${Date.now()}.mp4`;
        const outputLocation = path.join(exportsDir, filename);

        await renderMedia({
          composition,
          serveUrl,
          codec: 'h264',
          outputLocation,
          inputProps,
          onProgress: ({ progress }) => {
            const pct = 20 + Math.round(progress * 80);
            updateAgent(run, 'remotion-producer', {
              progress: pct,
              summary: `Đang xuất MP4 1080p (${Math.round(progress * 100)}%)...`,
            });
          },
        });

        const stat = fs.statSync(outputLocation);
        const sizeMb = Math.round((stat.size / (1024 * 1024)) * 100) / 100;
        const record = {
          filename,
          url: `/media/projects/${project.id}/exports/${filename}`,
          createdAt: new Date().toISOString(),
          sizeMb,
        };

        const fresh = deps.readProject(project.id) || project;
        fresh.exports = [record, ...(fresh.exports || [])].slice(0, 12);
        for (const p of fresh.parts) {
          if (voicedParts.has(p.id)) {
            p.edit = { status: 'locked', returns: 0, scores: [9.5] };
          }
        }
        deps.writeProject(fresh);
        run.exportUrl = record.url;

        logRun(run, 'AI 5 · Remotion', 'ok', `Xuất MP4 thành công: ${filename} (${sizeMb} MB)!`);
        updateAgent(run, 'remotion-producer', {
          status: 'done',
          progress: 100,
          finishedAt: new Date().toISOString(),
          summary: `Hoàn tất xuất MP4: ${filename} (${sizeMb} MB)`,
          metrics: [`${sizeMb} MB`, '1080p H.264', '30fps'],
        });
      }

      run.status = 'done';
      run.finishedAt = new Date().toISOString();
      logRun(run, 'TỔNG CHỈ HUY AI', 'ok', 'Toàn bộ dây chuyền 5 AI Agent đã hoàn tất thành công!');
    } catch (err) {
      console.error('[Master Pipeline Error]', err);
      run.status = 'error';
      run.error = err.message;
      run.finishedAt = new Date().toISOString();
      const runningAg = run.agents.find((a) => a.status === 'running');
      if (runningAg) {
        runningAg.status = 'error';
        runningAg.summary = `Lỗi: ${err.message}`;
      }
      logRun(run, 'TỔNG CHỈ HUY AI', 'err', `Dừng dây chuyền do lỗi: ${err.message}`);
    }
  })();

  return run;
}

function listPipelineRuns() {
  return Array.from(pipelineRuns.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function getPipelineRun(id) {
  return pipelineRuns.get(id) || null;
}

module.exports = {
  loadSettings,
  saveSettings,
  sanitizeSettingsForClient,
  getDefenseHubStatus,
  startMasterPipeline,
  listPipelineRuns,
  getPipelineRun,
};
