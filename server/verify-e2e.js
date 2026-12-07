const BASE = 'http://127.0.0.1:8765';

async function waitForJob(jobId, label) {
  while (true) {
    const res = await fetch(`${BASE}/api/jobs/${jobId}`);
    const { job } = await res.json();
    console.log(`[${label}] ${job.status} (${job.progress}%) — ${job.message}`);
    if (job.status === 'done') return job;
    if (job.status === 'error') throw new Error(job.error || job.message);
    await new Promise((r) => setTimeout(r, 2000));
  }
}

async function main() {
  const health = await (await fetch(`${BASE}/api/health`)).json();
  console.log('[Health]', JSON.stringify(health));

  const htmlRes = await fetch(`${BASE}/van-phong.html`);
  console.log('[UI /van-phong.html]', htmlRes.status, (await htmlRes.text()).includes('Xưởng Video Quân Sự AI'));

  // 1. Batch Kokoro TTS for all 6 scenes of Video 001
  console.log('\n--- Starting Batch Kokoro TTS for video-001-f35-vs-su57 ---');
  const ttsStart = await (
    await fetch(`${BASE}/api/projects/video-001-f35-vs-su57/tts-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
  ).json();
  await waitForJob(ttsStart.jobId, 'Kokoro TTS');

  // 2. Render P0 (Intro + Tactical Map with real Kokoro audio & word-synced subtitles) to real 1080p MP4
  console.log('\n--- Starting Remotion MP4 Render for Part P0 ---');
  const renderStart = await (
    await fetch(`${BASE}/api/projects/video-001-f35-vs-su57/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partId: 'P0' }),
    })
  ).json();
  const renderJob = await waitForJob(renderStart.jobId, 'Remotion MP4');
  console.log('\n[E2E SUCCESS] Exported MP4:', JSON.stringify(renderJob.result?.exportRecord));
}

main().catch((err) => {
  console.error('[E2E FAILED]', err);
  process.exit(1);
});
