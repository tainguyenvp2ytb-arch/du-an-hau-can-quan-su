const BASE = 'http://127.0.0.1:8765';

async function main() {
  const hubRes = await (await fetch(`${BASE}/api/hub/status`)).json();
  console.log('[Hub] Skills:', JSON.stringify({
    topicScout: hubRes.hub.skills.topicScout.installed,
    scriptwriter: hubRes.hub.skills.scriptwriter.installed,
    rankedTopics: hubRes.hub.rankedTopics.length,
    episodes: hubRes.hub.episodes.map((e) => `${e.slug} (${e.sceneCount} scenes, ${e.wordCount} words)`),
  }));

  console.log('\n--- Launching Master 5-Agent Sequential Pipeline on ep01-aircraft-carrier-economics (P0) ---');
  const startRes = await (
    await fetch(`${BASE}/api/pipeline/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'from-episode',
        episodeSlug: 'ep01-aircraft-carrier-economics',
        voice: 'bm_george',
        voiceScope: 'p0',
        autoRenderMp4: true,
      }),
    })
  ).json();

  const runId = startRes.run.id;
  console.log('[Pipeline Run ID]', runId);

  let lastSig = '';
  while (true) {
    const { run } = await (await fetch(`${BASE}/api/pipeline/runs/${runId}`)).json();
    const sig = run.agents.map((a) => `${a.id}:${a.status}(${a.progress}%)`).join(' | ');
    if (sig !== lastSig) {
      console.log('[Progress]', sig);
      lastSig = sig;
    }
    if (run.status === 'done') {
      console.log('\n[PIPELINE E2E SUCCESS]');
      console.log('Project ID:', run.projectId);
      console.log('Export URL:', run.exportUrl);
      console.log('Agents Summary:');
      for (const a of run.agents) {
        console.log(`  - ${a.name}: [${a.status}] ${a.summary} (${(a.metrics || []).join(', ')})`);
      }
      break;
    }
    if (run.status === 'error') {
      console.error('\n[PIPELINE E2E FAILED]', run.error);
      for (const l of run.logs.slice(-10)) console.error(`  [${l.ts}] ${l.agent}: ${l.text}`);
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
