import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PLAYABLE_FACTIONS, AMBUSH_FACTIONS, FACTIONS } from './data';
import {
  AMBUSH_TAUNT_LINES,
  EMOTION_BADGES,
  EMOTION_LABELS,
  LATE3K_PORTRAIT_SHEET_HEIGHT,
  LATE3K_PORTRAIT_SHEET_URL,
  LATE3K_PORTRAIT_SHEET_WIDTH,
  LORD_DIALOGUES,
  LUBU_TAUNT_LINES,
  LUZHI_DIALOGUES,
  LUZHI_PORTRAIT_HEIGHT,
  LUZHI_PORTRAIT_URL,
  LUZHI_PORTRAIT_WIDTH,
  PORTRAIT_CROPS,
  PORTRAIT_SEALS,
  PORTRAIT_SHEET_HEIGHT,
  PORTRAIT_SHEET_WIDTH,
  PORTRAIT_SHEET_URL,
  pickLordLine,
  type LordReactionTrigger,
  type PortraitEmotion,
} from './portraits';

test('PORTRAIT_CROPS defines valid /portraits-sheet.png crops for all 10 original factions without crossing sheet bounds', () => {
  const keys = [
    'wei',
    'shu',
    'wu',
    'lubu',
    'dongzhuo',
    'yuanshao',
    'sunjian',
    'sunce',
    'yuanshu',
    'yellow_turban',
  ] as const;

  for (const key of keys) {
    const cfg = PORTRAIT_CROPS[key];
    assert.equal(cfg.imageUrl, PORTRAIT_SHEET_URL);
    assert.equal(cfg.sheetWidth, PORTRAIT_SHEET_WIDTH);
    assert.equal(cfg.sheetHeight, PORTRAIT_SHEET_HEIGHT);
    assert.ok(cfg.bgPosition.includes('%'));
    assert.ok(cfg.bgSize.includes('%'));
    assert.ok(cfg.ringColor.startsWith('#'));
    assert.ok(cfg.rulerName.length > 0);
    assert.ok(cfg.cropSize >= 200 && cfg.cropSize <= 280);
    assert.ok(cfg.cx - cfg.cropSize / 2 >= 0);
    assert.ok(cfg.cx + cfg.cropSize / 2 <= PORTRAIT_SHEET_WIDTH);
    assert.ok(cfg.cy - cfg.cropSize / 2 >= 0);
    assert.ok(cfg.cy + cfg.cropSize / 2 <= PORTRAIT_SHEET_HEIGHT);
  }

  // Yellow Turban bottom-right crop must stay well clear of the tiny corner star (~x>1525, y>600)
  const yt = PORTRAIT_CROPS.yellow_turban;
  assert.ok(yt.cy + yt.cropSize / 2 < 600);

  // Updated faction palette separation checks
  assert.equal(FACTIONS.yuanshao.color, '#137a63');
  assert.equal(FACTIONS.yellow_turban.color, '#e0a400');
  assert.equal(FACTIONS.yuanshu.color, '#7e2260');
});

test('PORTRAIT_CROPS defines valid /portraits-late3k.png crops for 228 Late Three Kingdoms 4 warlords without bottom-right watermark', () => {
  const keys = ['zhugeliang', 'simayi', 'luxun', 'menghuo'] as const;

  for (const key of keys) {
    const cfg = PORTRAIT_CROPS[key];
    assert.equal(cfg.imageUrl, LATE3K_PORTRAIT_SHEET_URL);
    assert.equal(cfg.sheetWidth, LATE3K_PORTRAIT_SHEET_WIDTH);
    assert.equal(cfg.sheetHeight, LATE3K_PORTRAIT_SHEET_HEIGHT);
    assert.ok(cfg.bgPosition.includes('%'));
    assert.ok(cfg.bgSize.includes('%'));
    assert.ok(cfg.ringColor.startsWith('#'));
    assert.ok(cfg.rulerName.length > 0);
    assert.ok(cfg.cropSize >= 280 && cfg.cropSize <= 400);
    assert.ok(cfg.cx - cfg.cropSize / 2 >= 0);
    assert.ok(cfg.cx + cfg.cropSize / 2 <= LATE3K_PORTRAIT_SHEET_WIDTH);
    assert.ok(cfg.cy - cfg.cropSize / 2 >= 0);
    assert.ok(cfg.cy + cfg.cropSize / 2 <= LATE3K_PORTRAIT_SHEET_HEIGHT);
  }

  // Meng Huo crop must stay well clear of the bottom-right sparkle watermark (x>945, y>935) and secondary star (~x=890, y=880)
  const mh = PORTRAIT_CROPS.menghuo;
  assert.ok(mh.cy + mh.cropSize / 2 < 860, `Meng Huo crop bottom (${mh.cy + mh.cropSize / 2}) must avoid watermark`);
  assert.ok(mh.cx + mh.cropSize / 2 < 950, `Meng Huo crop right (${mh.cx + mh.cropSize / 2}) must avoid watermark`);
});

test('PORTRAIT_CROPS defines valid /portrait-luzhi.png crop and LUZHI_DIALOGUES for Grand General Lu Zhi', () => {
  const cfg = PORTRAIT_CROPS.luzhi;
  assert.equal(cfg.imageUrl, LUZHI_PORTRAIT_URL);
  assert.equal(cfg.sheetWidth, LUZHI_PORTRAIT_WIDTH);
  assert.equal(cfg.sheetHeight, LUZHI_PORTRAIT_HEIGHT);
  assert.equal(cfg.rulerName, '노식');
  assert.ok(cfg.cx - cfg.cropSize / 2 >= 0);
  assert.ok(cfg.cx + cfg.cropSize / 2 <= LUZHI_PORTRAIT_WIDTH);
  assert.ok(cfg.cy - cfg.cropSize / 2 >= 0);
  assert.ok(cfg.cy + cfg.cropSize / 2 <= LUZHI_PORTRAIT_HEIGHT);

  assert.equal(
    LUZHI_DIALOGUES.appear,
    '역적 무리들아! 대한의 금군이 천자의 명을 받들어 친정하였다!'
  );
  assert.equal(LUZHI_DIALOGUES.attack, '황실의 이름으로 역도를 토벌하라!');
  assert.equal(LUZHI_DIALOGUES.fire, '금군 화시(火矢) 일제 사격! 적진을 불태워라!');
  assert.equal(LUZHI_DIALOGUES.defend, '한실의 방진은 결코 무너지지 않는다!');
});

test('PORTRAIT_SEALS defines Hanja seal fallback portraits for all 15 non-neutral factions', () => {
  const expectedHanja = {
    wei: '魏',
    shu: '蜀',
    wu: '吳',
    lubu: '呂',
    dongzhuo: '董',
    yuanshao: '袁',
    sunjian: '堅',
    sunce: '策',
    yellow_turban: '黃',
    yuanshu: '術',
    zhugeliang: '亮',
    simayi: '懿',
    luxun: '遜',
    menghuo: '獲',
    luzhi: '盧',
  } as const;

  for (const [faction, hanja] of Object.entries(expectedHanja) as Array<
    [keyof typeof expectedHanja, string]
  >) {
    const cfg = PORTRAIT_SEALS[faction];
    assert.equal(cfg.hanja, hanja);
    assert.ok(cfg.ringColor.startsWith('#'));
    assert.ok(cfg.rulerName.length > 0);
  }
});

test('EMOTION_BADGES and EMOTION_LABELS cover all 7 portrait emotions accurately', () => {
  const expected: Record<PortraitEmotion, string | null> = {
    idle: null,
    attack: '⚔️',
    defend: '🛡️',
    victory: '✨',
    defeat: '💧',
    fire: '🔥',
    appear: '⚡',
  };

  for (const [emotion, badge] of Object.entries(expected) as [PortraitEmotion, string | null][]) {
    assert.equal(EMOTION_BADGES[emotion], badge);
    assert.ok(EMOTION_LABELS[emotion].length > 0);
  }
});

test('pickLordLine returns non-empty Korean dialogue for all 14 playable factions and ambush taunts cover all 5 ambush factions', () => {
  const triggers: LordReactionTrigger[] = [
    'idle',
    'recruit',
    'attack_win',
    'attack_lose',
    'defend_win',
    'defend_lose',
    'fire',
    'lubu_spawn',
    'lubu_defeated',
  ];

  assert.equal(ALL_PLAYABLE_FACTIONS.length, 14);
  assert.equal(AMBUSH_FACTIONS.length, 5);

  for (const faction of ALL_PLAYABLE_FACTIONS) {
    for (const trigger of triggers) {
      assert.ok(LORD_DIALOGUES[faction][trigger].length > 0);
      const line = pickLordLine(faction, trigger, 0);
      assert.ok(line.length > 4);
    }
  }

  for (const ambush of AMBUSH_FACTIONS) {
    assert.ok(AMBUSH_TAUNT_LINES[ambush].againstPlayer.length > 10);
    assert.ok(AMBUSH_TAUNT_LINES[ambush].againstRival.length > 10);
  }

  assert.ok(LUBU_TAUNT_LINES.againstPlayer.includes('방천화극'));
  assert.ok(LUBU_TAUNT_LINES.againstRival.includes('방천화극'));
  assert.ok(AMBUSH_TAUNT_LINES.yuanshu.againstPlayer.includes('원술'));
  assert.ok(AMBUSH_TAUNT_LINES.menghuo.againstPlayer.includes('등갑군'));
  assert.ok(AMBUSH_TAUNT_LINES.luzhi.againstPlayer.includes('대한의 금군'));
});
