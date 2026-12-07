const fs = require('fs');
const path = require('path');

function createSeedProjects() {
  const now = new Date().toISOString();

  const video001 = {
    id: 'video-001-f35-vs-su57',
    code: 'Video 001',
    title: 'F-35 Lightning II vs Su-57 Felon: Why Stealth Changed Air Combat',
    summary:
      'Phân tích chiến thuật 5th-Gen: tàng hình RCS, cảm biến hợp nhất AN/APG-81, năng lực sản xuất hàng loạt và kịch bản không chiến ngoài tầm nhìn (BVR).',
    channel: 'Defense Intel · Military Analysis',
    folderPath: 'data/projects/video-001-f35-vs-su57',
    fps: 30,
    width: 1920,
    height: 1080,
    defaultVoice: 'bm_george',
    bgmVolume: 0.14,
    parts: [
      {
        id: 'P0',
        label: 'P0 · Hook & Bối cảnh',
        packaging: { status: 'locked', returns: 0, scores: [9.6] },
        script: { status: 'locked', returns: 1, scores: [8.8, 9.5] },
        voice: { status: 'locked', returns: 0, scores: [9.4] },
        footage: { status: 'locked', returns: 0, scores: [9.3] },
        edit: { status: 'locked', returns: 1, scores: [8.9, 9.5] },
      },
      {
        id: 'P1',
        label: 'P1 · Công nghệ tàng hình & Radar',
        packaging: { status: 'locked', returns: 0, scores: [9.5] },
        script: { status: 'locked', returns: 0, scores: [9.4] },
        voice: { status: 'review', returns: 0, scores: [9.1] },
        footage: { status: 'locked', returns: 0, scores: [9.2] },
        edit: { status: 'review', returns: 0, scores: [9.0] },
      },
      {
        id: 'P2',
        label: 'P2 · So sánh thông số & Quy mô phi đội',
        packaging: { status: 'pending', returns: 0, scores: [] },
        script: { status: 'locked', returns: 1, scores: [8.7, 9.5] },
        voice: { status: 'pending', returns: 0, scores: [] },
        footage: { status: 'returned', returns: 1, scores: [8.4] },
        edit: { status: 'pending', returns: 0, scores: [] },
      },
    ],
    thumbnails: [
      { id: 't1', label: 'A', status: 'returned', returns: 1, score: 8.6, concept: 'F-35 vs Su-57 split red/blue' },
      { id: 't2', label: 'B', status: 'returned', returns: 1, score: 9.1, concept: 'Radar screen crosshair + stealth silhouette' },
      { id: 't3', label: 'C', status: 'returned', returns: 1, score: 9.3, concept: '0.001 m² vs 0.5 m² RCS badge' },
      { id: 't4', label: 'D', status: 'locked', returns: 0, score: 9.6, concept: 'Dark tactical map + F-35 nose close-up' },
      { id: 't5', label: 'E', status: 'locked', returns: 0, score: 9.5, concept: '1,100 vs 30 fleet comparison visual' },
    ],
    scenes: [
      {
        id: 's-1',
        partId: 'P0',
        title: 'Cảnh 0-1 · Mở đầu: Kỷ nguyên chiến đấu cơ thế hệ 5',
        type: 'chapter-title',
        durationSec: 5.5,
        transition: 'fade',
        narration:
          'Modern air dominance is no longer decided by dogfights. Today, the winner is the pilot who sees and fires first.',
        voice: 'bm_george',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'PART 00 // AIR SUPERIORITY BRIEFING',
        headline: 'F-35 VS SU-57',
        subtext: 'Why Invisible Sensor Networks Replaced Traditional Dogfighting',
        accentColor: '#f59e0b',
      },
      {
        id: 's-2',
        partId: 'P0',
        title: 'Cảnh 0-2 · Bản đồ chiến thuật tầm tác chiến',
        type: 'tactical-map',
        durationSec: 7.5,
        transition: 'zoom',
        narration:
          'Across contested airspace stretching over twelve hundred kilometers, fifth generation stealth fighters operate deep inside enemy radar coverage without being detected.',
        voice: 'bm_george',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'INDO-PACIFIC THEATER // RANGE ANALYSIS',
        subtext: 'Internal fuel combat radius without external drop tanks preserves low radar cross-section.',
        accentColor: '#f59e0b',
        mapConfig: {
          region: 'indo-pacific',
          focusLabel: 'CONTESTED AIRSPACE',
          metric: '~1,239 KM',
          metricSub: 'STEALTH COMBAT RADIUS',
          targetX: 46,
          targetY: 44,
          originX: 24,
          originY: 31,
          rangeRadius: 230,
        },
      },
      {
        id: 's-3',
        partId: 'P1',
        title: 'Cảnh 1-1 · Chi phí đơn chiếc F-35A',
        type: 'stat-counter',
        durationSec: 6.0,
        transition: 'fade',
        narration:
          'Through massive allied production scale, the flyaway cost of an F-35A has dropped to roughly eighty two million dollars per jet.',
        voice: 'bm_george',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'PENTAGON PROCUREMENT REPORT',
        subtext: 'Lower than several upgraded 4.5-generation twin-engine fighters on the global market.',
        accentColor: '#f59e0b',
        counterConfig: {
          prefix: '$',
          startValue: 0,
          endValue: 82,
          suffix: 'M',
          caption: 'UNIT FLYAWAY COST · F-35A LOT 15–17',
          badgeText: 'ECONOMIES OF SCALE',
        },
      },
      {
        id: 's-4',
        partId: 'P1',
        title: 'Cảnh 1-2 · Biểu đồ tốc độ bàn giao phi đội tàng hình',
        type: 'line-chart',
        durationSec: 7.5,
        transition: 'slide',
        narration:
          'Look at the production numbers. In just eight years, global F-35 deliveries surged past eleven hundred operational aircraft across nineteen allied nations.',
        voice: 'bm_george',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'PRODUCTION SCALE ANALYSIS',
        accentColor: '#f59e0b',
        chartConfig: {
          title: 'Cumulative F-35 Global Deliveries',
          unit: 'Operational Jets',
          badgeText: 'LOCKHEED MARTIN / DOD DATA',
          points: [
            { label: '2018', value: 340 },
            { label: '2020', value: 600 },
            { label: '2022', value: 890 },
            { label: '2024', value: 1110 },
            { label: '2026', value: 1360 },
          ],
        },
      },
      {
        id: 's-5',
        partId: 'P2',
        title: 'Cảnh 2-1 · So sánh thông số F-35A vs Su-57',
        type: 'weapon-compare',
        durationSec: 8.0,
        transition: 'fade',
        narration:
          'While Russia’s Su-57 boasts higher top speed and thrust vectoring agility, the F-35 dominates in radar cross-section, sensor fusion, and active fleet scale.',
        voice: 'bm_george',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'HEAD-TO-HEAD TECHNICAL COMPARISON',
        accentColor: '#f59e0b',
        compareConfig: {
          title: 'F-35A Lightning II vs Su-57 Felon',
          leftName: 'F-35A LIGHTNING II',
          rightName: 'SU-57 FELON',
          leftColor: '#38bdf8',
          rightColor: '#ef4444',
          rows: [
            { label: 'Stealth Rating (RCS)', leftVal: 96, rightVal: 54, leftText: '~0.001 m²', rightText: '~0.1–0.5 m²' },
            { label: 'Operational Fleet', leftVal: 95, rightVal: 10, leftText: '1,100+ Jets', rightText: '~30 Jets' },
            { label: 'Max Speed', leftVal: 74, rightVal: 94, leftText: 'Mach 1.6', rightText: 'Mach 2.0' },
            { label: 'Sensor Fusion Suite', leftVal: 98, rightVal: 72, leftText: 'AN/APG-81 + EOTS', rightText: 'N036 Byelka' },
          ],
        },
      },
      {
        id: 's-6',
        partId: 'P2',
        title: 'Cảnh 2-2 · Kết luận chiến thuật & Hạ tầng mạng',
        type: 'footage-overlay',
        durationSec: 6.5,
        transition: 'fade',
        narration:
          'In twenty first century warfare, stealth is not just about shape. It is about turning every fighter into a flying command node.',
        voice: 'bm_george',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'TACTICAL CONCLUSION',
        headline: 'NETWORK-CENTRIC AIR DOMINANCE',
        subtext: 'Real-time MADL data links share radar tracks across jets, ships, and missile batteries.',
        accentColor: '#f59e0b',
        overlayConfig: {
          classification: 'STRATEGIC ASSESSMENT // 2026',
          stat1Label: 'INTERNAL WEAPONS BAY',
          stat1Value: '2,600 KG STEALTH',
          stat2Label: 'DATA FUSION LINK',
          stat2Value: 'MADL + LINK 16',
        },
      },
    ],
    exports: [],
    updatedAt: now,
  };

  const video002 = {
    id: 'video-002-aircraft-carriers',
    code: 'Video 002',
    title: 'Why Modern Aircraft Carriers Are Nearly Impossible to Sink',
    summary:
      'Phân tích cấu trúc giáp nhiều lớp của tàu sân bay lớp Gerald R. Ford, đội hình hộ tống Aegis và chiến thuật phòng thủ tên lửa siêu vượt âm.',
    channel: 'Defense Intel · Military Analysis',
    folderPath: 'data/projects/video-002-aircraft-carriers',
    fps: 30,
    width: 1920,
    height: 1080,
    defaultVoice: 'bm_lewis',
    bgmVolume: 0.14,
    parts: [
      {
        id: 'P0',
        label: 'P0 · Hook & Cấu trúc nhóm tác chiến',
        packaging: { status: 'locked', returns: 0, scores: [9.5] },
        script: { status: 'locked', returns: 0, scores: [9.6] },
        voice: { status: 'review', returns: 0, scores: [9.2] },
        footage: { status: 'returned', returns: 1, scores: [8.5] },
        edit: { status: 'pending', returns: 0, scores: [] },
      },
      {
        id: 'P1',
        label: 'P1 · Lá chắn phòng không 3 tầng Aegis',
        packaging: { status: 'pending', returns: 0, scores: [] },
        script: { status: 'review', returns: 0, scores: [9.1] },
        voice: { status: 'pending', returns: 0, scores: [] },
        footage: { status: 'pending', returns: 0, scores: [] },
        edit: { status: 'pending', returns: 0, scores: [] },
      },
    ],
    thumbnails: [
      { id: 't1', label: 'A', status: 'returned', returns: 1, score: 8.8, concept: 'Carrier cross-section armor layers' },
      { id: 't2', label: 'B', status: 'locked', returns: 0, score: 9.5, concept: 'Carrier strike group radar dome' },
    ],
    scenes: [
      {
        id: 'c-1',
        partId: 'P0',
        title: 'Cảnh 0-1 · Mở đầu: Pháo đài nổi 100.000 tấn',
        type: 'chapter-title',
        durationSec: 5.5,
        transition: 'fade',
        narration:
          'A nuclear aircraft carrier never sails alone. It sits at the center of the deadliest defensive bubble ever built at sea.',
        voice: 'bm_lewis',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'NAVAL WARFARE // CARRIER STRIKE GROUP',
        headline: 'FLOATING FORTRESS',
        subtext: 'Inside the Layered Defense of a $13 Billion Supercarriers',
        accentColor: '#38bdf8',
      },
      {
        id: 'c-2',
        partId: 'P0',
        title: 'Cảnh 0-2 · Chi phí đóng tàu USS Gerald R. Ford',
        type: 'stat-counter',
        durationSec: 6.0,
        transition: 'fade',
        narration:
          'At thirteen billion dollars per hull, the Gerald R. Ford class is the most expensive warship in human history.',
        voice: 'bm_lewis',
        speed: 1.0,
        showSubtitles: true,
        topLabel: 'US NAVY SHIPBUILDING PROGRAM',
        accentColor: '#38bdf8',
        counterConfig: {
          prefix: '$',
          startValue: 0,
          endValue: 13,
          suffix: 'B',
          caption: 'CONSTRUCTION COST · CVN-78 GERALD R. FORD',
          badgeText: '100,000 TONS DISPLACEMENT',
        },
      },
    ],
    exports: [],
    updatedAt: now,
  };

  return [video001, video002];
}

function ensureSeedData(projectsDir) {
  fs.mkdirSync(projectsDir, { recursive: true });
  const existing = fs
    .readdirSync(projectsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(projectsDir, d.name, 'project.json')));

  if (existing.length > 0) return;

  for (const proj of createSeedProjects()) {
    const dir = path.join(projectsDir, proj.id);
    fs.mkdirSync(path.join(dir, 'audio'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'exports'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify(proj, null, 2), 'utf-8');
  }
}

module.exports = { ensureSeedData };
