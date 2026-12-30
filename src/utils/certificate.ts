import { getAchievementTitleByLabelOrId } from '../game/codex';
import {
  FACTIONS,
  VICTORY_RANK_STYLES,
  getScenarioFactionColor,
  getScenarioFactionLabel,
} from '../game/data';
import {
  PORTRAIT_CROPS,
  PORTRAIT_SEALS,
  PORTRAIT_SHEET_URL,
} from '../game/portraits';
import {
  RELIC_DEFINITIONS,
  RELIC_SHEET_CROPS,
  RELIC_SHEET_HEIGHT,
  RELIC_SHEET_URL,
  RELIC_SHEET_WIDTH,
  type RelicId,
} from '../game/relics';
import { getScenarioConfig, normalizeScenarioId } from '../game/scenarios';
import type { PlayableFactionId, ScenarioId, VictoryRank } from '../game/types';

export const SHARE_URL = 'https://dalkak3k.vercel.app';
export const SHARE_WATERMARK = 'dalkak3k.vercel.app';

export interface CertificateData {
  scenarioId?: ScenarioId;
  nickname: string;
  factionId: PlayableFactionId;
  rank: VictoryRank;
  rankTitle: string;
  turns: number;
  totalScore: number;
  baseScore: number;
  lubuBonus: number;
  troopBonus: number;
  battlesWon: number;
  battlesFought: number;
  totalTroops: number;
  lubuSpawned: boolean;
  lubuDefeated: boolean;
  acquiredRelics?: readonly RelicId[];
  titleBadge?: string | null;
}

export function resolveDisplayNickname(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : '무명 영웅';
}

export function getCertificateFilename(rawNickname: string): string {
  const display = resolveDisplayNickname(rawNickname);
  const safe = display
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_')
    .trim();
  return `딸깍삼국지_결산_${safe || '무명영웅'}.png`;
}

export function sanitizeCertificateRelics(
  relicIds?: readonly RelicId[] | null
): RelicId[] {
  if (!Array.isArray(relicIds) || relicIds.length === 0) return [];
  const seen = new Set<RelicId>();
  const out: RelicId[] = [];
  for (const id of relicIds) {
    if (typeof id === 'string' && id in RELIC_DEFINITIONS && !seen.has(id as RelicId)) {
      seen.add(id as RelicId);
      out.push(id as RelicId);
    }
  }
  return out;
}

/**
 * Computes exact source crop coordinates on `public/relics-sheet.jpg` (`1600x900`)
 * for crisp square Canvas rendering of any of the 15 relics.
 */
export function getRelicSheetSourceRect(relicId: RelicId): {
  sx: number;
  sy: number;
  sWidth: number;
  sHeight: number;
} {
  const crop = RELIC_SHEET_CROPS[relicId];
  const half = crop.cropSize / 2;
  const sx = Math.max(
    0,
    Math.min(RELIC_SHEET_WIDTH - crop.cropSize, Math.round(crop.cx - half))
  );
  const sy = Math.max(
    0,
    Math.min(RELIC_SHEET_HEIGHT - crop.cropSize, Math.round(crop.cy - half))
  );
  return {
    sx,
    sy,
    sWidth: crop.cropSize,
    sHeight: crop.cropSize,
  };
}

export function formatShareText(data: CertificateData): string {
  const displayName = resolveDisplayNickname(data.nickname);
  const titleDef = getAchievementTitleByLabelOrId(data.titleBadge);
  const titlePrefix = titleDef ? `[${titleDef.label}] ` : '';
  const scenario = getScenarioConfig(normalizeScenarioId(data.scenarioId));
  const faction = FACTIONS[data.factionId];
  const factionShareLabel =
    scenario.id === 'if_chaos' || (scenario.id === 'warlords_195' && data.factionId === 'wei')
      ? getScenarioFactionLabel(data.factionId, scenario.id)
      : `${faction.shortName} · ${faction.ruler}`;
  const ambushText = data.lubuDefeated
    ? '토벌 완료 (+1,500점)'
    : data.lubuSpawned
      ? '미토벌'
      : '미출현';

  const relics = sanitizeCertificateRelics(data.acquiredRelics);
  const lines = [
    `[딸깍 삼국지 — 5분만에 천하통일 · ${scenario.name}]`,
    `${titlePrefix}${displayName} 군주 (${factionShareLabel}) 천하통일 달성!`,
    `등급: ${data.rank} (${data.rankTitle}) | 최종 점수: ${data.totalScore.toLocaleString('ko-KR')}점`,
    `소요 턴: ${data.turns}턴 | 전투 승리: ${data.battlesWon}/${data.battlesFought} | 최종 병력: ${data.totalTroops.toLocaleString('ko-KR')}명`,
    `${scenario.ambushDefeatLabel}: ${ambushText}`,
  ];
  if (relics.length > 0) {
    lines.push(`획득 전리품: ${relics.map((id) => RELIC_DEFINITIONS[id].name).join(' · ')}`);
  }
  lines.push(`도전하기: ${SHARE_URL}`);
  return lines.join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

const cachedImageAssets = new Map<string, HTMLImageElement>();
const imageAssetLoadPromises = new Map<string, Promise<HTMLImageElement | null>>();

function preloadImageAsset(imageUrl: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const cached = cachedImageAssets.get(imageUrl);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const existingPromise = imageAssetLoadPromises.get(imageUrl);
  if (existingPromise) {
    return existingPromise;
  }

  const loadPromise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      cachedImageAssets.set(imageUrl, img);
      resolve(img);
    };
    img.onerror = () => {
      imageAssetLoadPromises.delete(imageUrl);
      resolve(null);
    };
    img.src = imageUrl;
  });

  imageAssetLoadPromises.set(imageUrl, loadPromise);
  return loadPromise;
}

/**
 * Preloads the requested portrait sprite sheet once in browser environments so Canvas
 * certificate generation renders crisp circular portraits with zero flicker.
 */
export function preloadPortraitSheet(
  imageUrl: string = PORTRAIT_SHEET_URL
): Promise<HTMLImageElement | null> {
  return preloadImageAsset(imageUrl);
}

/**
 * Preloads `public/relics-sheet.jpg` (`1600x900`) so Certificate 2.0 renders razor-sharp
 * gold-framed square relic thumbnails directly onto the Canvas.
 */
export function preloadRelicSheet(
  imageUrl: string = RELIC_SHEET_URL
): Promise<HTMLImageElement | null> {
  return preloadImageAsset(imageUrl);
}

export function generateCertificateCanvas(
  data: CertificateData,
  portraitImg?: HTMLImageElement | null,
  relicSheetImg?: HTMLImageElement | null
): HTMLCanvasElement {
  const uniqueRelics = sanitizeCertificateRelics(data.acquiredRelics);
  const hasRelics = uniqueRelics.length > 0;
  const titleDef = getAchievementTitleByLabelOrId(data.titleBadge);

  const width = 1080;
  const height = hasRelics ? 1368 : 1260;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('캔버스 컨텍스트를 초기화할 수 없습니다.');
  }

  const displayName = resolveDisplayNickname(data.nickname);
  const scenario = getScenarioConfig(normalizeScenarioId(data.scenarioId));
  const factionPalette = getScenarioFactionColor(data.factionId, scenario.id);
  const ambushPalette = getScenarioFactionColor(scenario.ambushFaction, scenario.id);
  const serifFont = "'Noto Serif KR', 'Batang', Georgia, serif";
  const sansFont = "'IBM Plex Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

  // 1. Aged Hanji Parchment Background
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    80,
    width * 0.5,
    height * 0.5,
    width * 0.85
  );
  bgGrad.addColorStop(0, '#faf3e2');
  bgGrad.addColorStop(0.68, '#efe2c6');
  bgGrad.addColorStop(1, '#ddca9f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle mulberry fiber strokes
  ctx.save();
  ctx.strokeStyle = 'rgba(155, 130, 88, 0.2)';
  ctx.lineWidth = 1.6;
  const fibers = [
    [95, 120, 148, 124],
    [830, 195, 892, 189],
    [130, 560, 185, 566],
    [910, 620, 965, 613],
    [220, height - 280, 290, height - 286],
    [760, height - 240, 835, height - 234],
  ];
  for (const [x1, y1, x2, y2] of fibers) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 - 8, x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // Soft ink-wash mountain silhouettes along bottom edge
  ctx.save();
  const mGrad = ctx.createLinearGradient(0, height - 270, 0, height - 48);
  mGrad.addColorStop(0, 'rgba(92, 79, 62, 0.16)');
  mGrad.addColorStop(1, 'rgba(92, 79, 62, 0.02)');
  ctx.fillStyle = mGrad;
  ctx.beginPath();
  ctx.moveTo(46, height - 56);
  ctx.quadraticCurveTo(185, height - 240, 320, height - 150);
  ctx.quadraticCurveTo(465, height - 265, 625, height - 145);
  ctx.quadraticCurveTo(790, height - 255, 945, height - 135);
  ctx.lineTo(width - 46, height - 56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Antique Scroll Double Frame & Corner Accents
  ctx.strokeStyle = '#99825c';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.save();
  ctx.strokeStyle = 'rgba(153, 130, 92, 0.65)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(52, 52, width - 104, height - 104);
  ctx.restore();

  // Corner brass brackets
  ctx.fillStyle = '#8b6f41';
  const corners = [
    [36, 36],
    [width - 52, 36],
    [36, height - 52],
    [width - 52, height - 52],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx, cy, 16, 16);
  }

  // 3. Top Header: Cinnabar Seal + Official Title
  const sealX = 96;
  const sealY = 98;
  drawRoundedRect(ctx, sealX, sealY, 84, 84, 10);
  ctx.fillStyle = '#9e2a22';
  ctx.fill();
  ctx.strokeStyle = '#6b1a14';
  ctx.lineWidth = 3;
  ctx.stroke();

  drawRoundedRect(ctx, sealX + 8, sealY + 8, 68, 68, 6);
  ctx.strokeStyle = 'rgba(250, 243, 227, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#faf3e3';
  ctx.font = `900 46px ${serifFont}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('統', sealX + 42, sealY + 45);

  // Title text
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#7a5221';
  ctx.font = `700 24px ${sansFont}`;
  ctx.fillText(`천하통일 인증서 · ${scenario.name}`, sealX + 108, sealY + 26);

  ctx.fillStyle = '#1f1a14';
  ctx.font = `900 44px ${serifFont}`;
  ctx.fillText('딸깍 삼국지', sealX + 106, sealY + 74);

  ctx.fillStyle = '#5c4c38';
  ctx.font = `600 22px ${sansFont}`;
  ctx.fillText('5분만에 천하통일', sealX + 350, sealY + 72);

  // Top-right Rank Seal Stamp (도장) — 7-tier SS~E styling
  const rankStyle = VICTORY_RANK_STYLES[data.rank] ?? VICTORY_RANK_STYLES.C;
  ctx.save();
  ctx.translate(width - 178, 174);
  ctx.rotate(0.06);
  drawRoundedRect(ctx, -74, -74, 148, 148, 16);
  if (rankStyle.canvasFillEnd) {
    const stampGrad = ctx.createLinearGradient(-74, -74, 74, 74);
    stampGrad.addColorStop(0, rankStyle.canvasFillStart);
    stampGrad.addColorStop(0.5, '#b8291d');
    stampGrad.addColorStop(1, rankStyle.canvasFillEnd);
    ctx.fillStyle = stampGrad;
  } else {
    ctx.fillStyle = rankStyle.canvasFillStart;
  }
  ctx.fill();
  ctx.strokeStyle = rankStyle.canvasBorder;
  ctx.lineWidth = rankStyle.isTopTier ? 5 : 4;
  ctx.stroke();

  drawRoundedRect(ctx, -62, -62, 124, 124, 10);
  ctx.strokeStyle = rankStyle.canvasInnerBorder;
  ctx.lineWidth = rankStyle.isTopTier ? 2.8 : 2.4;
  ctx.stroke();

  ctx.fillStyle = rankStyle.canvasText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 20px ${sansFont}`;
  ctx.fillText('통일 등급', 0, -34);

  const rankFontSize = data.rank.length >= 2 ? 58 : 72;
  ctx.font = `900 ${rankFontSize}px ${serifFont}`;
  ctx.fillText(data.rank, 0, 20);
  ctx.restore();

  // Divider below header
  ctx.strokeStyle = '#ccb792';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 232);
  ctx.lineTo(width - 96, 232);
  ctx.stroke();

  // 4. Lord Portrait, Nickname, Equipped Achievement Title Seal & Faction Plaque
  const heroY = 264;
  drawRoundedRect(ctx, 96, heroY, width - 192, 186, 14);
  ctx.fillStyle = 'rgba(251, 246, 234, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#c6b18b';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Faction color ribbon bar on left side of hero block
  drawRoundedRect(ctx, 118, heroY + 28, 12, 130, 6);
  ctx.fillStyle = factionPalette.color;
  ctx.fill();

  // Circular Lord Portrait
  const avatarCx = 204;
  const avatarCy = heroY + 93;
  const avatarR = 58;
  const crop = PORTRAIT_CROPS[data.factionId];
  const seal = PORTRAIT_SEALS[data.factionId];
  const sheetImage = portraitImg ?? cachedImageAssets.get(crop.imageUrl) ?? null;

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (sheetImage && sheetImage.complete && sheetImage.naturalWidth > 0) {
    ctx.fillStyle = crop.backdropColor;
    ctx.fillRect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2);
    const sx = crop.cx - crop.cropSize / 2;
    const sy = crop.cy - crop.cropSize / 2;
    ctx.drawImage(
      sheetImage,
      sx,
      sy,
      crop.cropSize,
      crop.cropSize,
      avatarCx - avatarR,
      avatarCy - avatarR,
      avatarR * 2,
      avatarR * 2
    );
  } else {
    const sealGrad = ctx.createRadialGradient(
      avatarCx - avatarR * 0.35,
      avatarCy - avatarR * 0.35,
      8,
      avatarCx,
      avatarCy,
      avatarR
    );
    sealGrad.addColorStop(0, seal.bgColor);
    sealGrad.addColorStop(1, seal.darkColor);
    ctx.fillStyle = sealGrad;
    ctx.fillRect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2);
    ctx.fillStyle = seal.glyphColor;
    ctx.font = `900 56px ${serifFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(seal.hanja, avatarCx, avatarCy + 3);
  }
  ctx.restore();

  // Crisp faction-colored portrait ring
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
  ctx.strokeStyle =
    data.factionId === 'yellow_turban' ? factionPalette.darkColor : factionPalette.color;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  const textStartX = 286;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = factionPalette.darkColor;
  ctx.font = `700 25px ${sansFont}`;
  ctx.fillText(
    `${scenario.name} · ${getScenarioFactionLabel(data.factionId, scenario.id)}`,
    textStartX,
    heroY + 58
  );

  // Nickname + Optional Equipped Achievement Title Seal right next to it
  ctx.fillStyle = '#1f1a14';
  ctx.font = `900 50px ${serifFont}`;
  ctx.fillText(displayName, textStartX, heroY + 122);

  if (titleDef) {
    const nameWidth = ctx.measureText(displayName).width;
    ctx.font = `900 24px ${serifFont}`;
    const labelWidth = ctx.measureText(titleDef.label).width;
    const badgeW = Math.max(98, Math.ceil(labelWidth + 30));
    const badgeH = 42;
    const maxBadgeX = width - 124 - badgeW;
    const badgeX = Math.min(maxBadgeX, textStartX + nameWidth + 18);
    const badgeY = heroY + 84;

    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 7);
    ctx.fillStyle = titleDef.sealBg;
    ctx.fill();
    ctx.strokeStyle = titleDef.sealBorder;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    drawRoundedRect(ctx, badgeX + 4, badgeY + 4, badgeW - 8, badgeH - 8, 4);
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = titleDef.sealText;
    ctx.font = `900 23px ${serifFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleDef.label, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#6c5a42';
  ctx.font = `600 22px ${sansFont}`;
  ctx.fillText(
    titleDef
      ? `등급 호칭: ${data.rankTitle} · 업적 인장: [${titleDef.label}]`
      : `칭호: ${data.rankTitle}`,
    textStartX,
    heroY + 162
  );

  // 5. Final Achievement Score Banner
  const scoreY = 474;
  drawRoundedRect(ctx, 96, scoreY, width - 192, 170, 14);
  ctx.fillStyle = '#f3e4bf';
  ctx.fill();
  ctx.strokeStyle = '#bfa165';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#6b4f1b';
  ctx.font = `700 24px ${sansFont}`;
  ctx.fillText('최종 업적 점수', width / 2, scoreY + 44);

  ctx.fillStyle = '#1d1711';
  ctx.font = `900 64px ${serifFont}`;
  ctx.fillText(`${data.totalScore.toLocaleString('ko-KR')}점`, width / 2, scoreY + 112);

  ctx.fillStyle = '#6a542d';
  ctx.font = `600 21px ${sansFont}`;
  ctx.fillText(
    `기본 ${data.baseScore.toLocaleString('ko-KR')}  +  ${scenario.ambushDefeatLabel} ${data.lubuBonus.toLocaleString('ko-KR')}  +  잔여 병력 ${data.troopBonus.toLocaleString('ko-KR')}`,
    width / 2,
    scoreY + 148
  );

  // 5.5 Certificate 2.0: High-Res Cropped Relic Thumbnails Bar (only when >= 1 relic acquired)
  let gridY = 676;
  if (hasRelics) {
    const relicBarX = 96;
    const relicBarY = 664;
    const relicBarW = width - 192;
    const relicBarH = 126;
    drawRoundedRect(ctx, relicBarX, relicBarY, relicBarW, relicBarH, 13);
    ctx.fillStyle = 'rgba(250, 243, 226, 0.96)';
    ctx.fill();
    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#6b4f1b';
    ctx.font = `700 20px ${sansFont}`;
    ctx.fillText(
      `노획 · 계승 전리품 (${uniqueRelics.length}종)`,
      relicBarX + 26,
      relicBarY + 34
    );

    const resolvedRelicSheet =
      relicSheetImg ?? cachedImageAssets.get(RELIC_SHEET_URL) ?? null;
    const maxAvailW = relicBarW - 52;
    const gap = uniqueRelics.length >= 12 ? 8 : 10;
    const rawIconSize = Math.floor(
      (maxAvailW - gap * (uniqueRelics.length - 1)) / Math.max(1, uniqueRelics.length)
    );
    const iconSize = Math.max(46, Math.min(64, rawIconSize));
    const iconTop = relicBarY + 48;

    uniqueRelics.forEach((relicId, idx) => {
      const ix = relicBarX + 26 + idx * (iconSize + gap);
      const iy = iconTop;
      const def = RELIC_DEFINITIONS[relicId];
      const rect = getRelicSheetSourceRect(relicId);

      ctx.save();
      drawRoundedRect(ctx, ix, iy, iconSize, iconSize, 8);
      ctx.fillStyle = '#f4e9d2';
      ctx.fill();
      ctx.clip();

      if (
        resolvedRelicSheet &&
        resolvedRelicSheet.complete &&
        resolvedRelicSheet.naturalWidth > 0
      ) {
        ctx.drawImage(
          resolvedRelicSheet,
          rect.sx,
          rect.sy,
          rect.sWidth,
          rect.sHeight,
          ix,
          iy,
          iconSize,
          iconSize
        );
      } else {
        ctx.fillStyle = '#efe0be';
        ctx.fillRect(ix, iy, iconSize, iconSize);
        ctx.fillStyle = def.accentColor;
        ctx.font = `900 ${Math.round(iconSize * 0.46)}px ${serifFont}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          RELIC_SHEET_CROPS[relicId].fallbackGlyph,
          ix + iconSize / 2,
          iy + iconSize / 2 + 1
        );
      }
      ctx.restore();

      // Double gold-leaf frame around each relic thumbnail
      drawRoundedRect(ctx, ix, iy, iconSize, iconSize, 8);
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      drawRoundedRect(ctx, ix + 2.5, iy + 2.5, iconSize - 5, iconSize - 5, 6);
      ctx.strokeStyle = 'rgba(255, 248, 228, 0.72)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    gridY = 812;
  }

  // 6. 2x2 Battlefield Statistics Cards
  const colGap = 28;
  const rowGap = 22;
  const cardW = (width - 192 - colGap) / 2;
  const cardH = 148;

  const statCards: Array<{
    label: string;
    value: string;
    accent?: string;
    highlightBg?: string;
  }> = [
    {
      label: '소요 턴',
      value: `${data.turns}턴`,
    },
    {
      label: '전투 승리',
      value: `${data.battlesWon} / ${data.battlesFought}회`,
    },
    {
      label: '최종 총병력',
      value: `${data.totalTroops.toLocaleString('ko-KR')}명`,
    },
    {
      label: scenario.ambushDefeatLabel,
      value: data.lubuDefeated ? '토벌 완료 (+1,500)' : data.lubuSpawned ? '미토벌' : '미출현',
      accent: data.lubuDefeated ? ambushPalette.darkColor : '#5e503f',
      highlightBg: data.lubuDefeated ? ambushPalette.softBg : undefined,
    },
  ];

  statCards.forEach((card, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 96 + col * (cardW + colGap);
    const y = gridY + row * (cardH + rowGap);

    drawRoundedRect(ctx, x, y, cardW, cardH, 12);
    ctx.fillStyle = card.highlightBg ?? 'rgba(247, 239, 221, 0.94)';
    ctx.fill();
    ctx.strokeStyle = data.lubuDefeated && idx === 3 ? ambushPalette.color : '#d1be9a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#6c5c46';
    ctx.font = `600 23px ${sansFont}`;
    ctx.fillText(card.label, x + 30, y + 50);

    ctx.fillStyle = card.accent ?? '#1f1a14';
    ctx.font = `900 ${idx === 3 && data.lubuDefeated ? 34 : 42}px ${serifFont}`;
    ctx.fillText(card.value, x + 30, y + 112);
  });

  // 7. Bottom Watermark Footer
  const footerY = height - 114;
  ctx.strokeStyle = '#cbb792';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(160, footerY - 34);
  ctx.lineTo(width - 160, footerY - 34);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#64543e';
  ctx.font = `700 26px ${sansFont}`;
  ctx.fillText(SHARE_WATERMARK, width / 2, footerY + 12);

  ctx.fillStyle = '#86745a';
  ctx.font = `500 18px ${sansFont}`;
  ctx.fillText('15개 중원 성지 천하통일 공식 기록', width / 2, footerY + 44);

  return canvas;
}

const IN_APP_BROWSER_REGEX =
  /KAKAOTALK|NAVER|Instagram|\bLine\b|FBAN|FBAV|FB_IAB|DaumApps|MicroMessenger/i;

/**
 * Detects KakaoTalk, Naver, Instagram, Line, Facebook, and similar in-app WebViews
 * where programmatic `<a download>` on `blob:`/`data:` URLs fails with "unsupported format".
 */
export function isInAppBrowser(userAgent?: string): boolean {
  const ua =
    typeof userAgent === 'string'
      ? userAgent
      : typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string'
        ? navigator.userAgent
        : '';
  if (!ua) return false;
  return IN_APP_BROWSER_REGEX.test(ua);
}

export interface CertificatePreviewAsset {
  dataUrl: string;
  filename: string;
  file: File | null;
  canNativeShareFile: boolean;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const base64 = dataUrl.split(',')[1] ?? '';
  const byteStr = atob(base64);
  const arr = new Uint8Array(byteStr.length);
  for (let i = 0; i < byteStr.length; i++) {
    arr[i] = byteStr.charCodeAt(i);
  }
  return new Blob([arr], { type: 'image/png' });
}

function createPngFileSafe(blob: Blob, filename: string): File | null {
  if (typeof File === 'undefined') return null;
  try {
    return new File([blob], filename, { type: 'image/png' });
  } catch {
    return null;
  }
}

export function canSharePngFile(file: File | null): boolean {
  if (!file || typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return Boolean(navigator.canShare({ files: [file] }));
  } catch {
    return false;
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

export async function generateCertificateBlob(data: CertificateData): Promise<Blob> {
  const sheetUrl = PORTRAIT_CROPS[data.factionId]?.imageUrl ?? PORTRAIT_SHEET_URL;
  const [portraitImg, relicSheetImg] = await Promise.all([
    preloadPortraitSheet(sheetUrl),
    preloadRelicSheet(),
  ]);
  const canvas = generateCertificateCanvas(data, portraitImg, relicSheetImg);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }
      try {
        resolve(dataUrlToBlob(canvas.toDataURL('image/png')));
      } catch (err) {
        reject(err instanceof Error ? err : new Error('이미지 생성에 실패했습니다.'));
      }
    }, 'image/png');
  });
}

/**
 * Generates an inline `data:image/png;base64,...` image and optional `File`
 * for the long-press preview modal in KakaoTalk / in-app browsers.
 */
export function generateCertificatePreviewAsset(data: CertificateData): CertificatePreviewAsset {
  const canvas = generateCertificateCanvas(data);
  const dataUrl = canvas.toDataURL('image/png');
  const filename = getCertificateFilename(data.nickname);
  const blob = dataUrlToBlob(dataUrl);
  const file = createPngFileSafe(blob, filename);
  const canNativeShareFile = canSharePngFile(file);

  return {
    dataUrl,
    filename,
    file,
    canNativeShareFile,
  };
}

export async function downloadCertificateImage(data: CertificateData): Promise<string> {
  const blob = await generateCertificateBlob(data);
  const filename = getCertificateFilename(data.nickname);
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

export async function shareCertificateFile(
  file: File,
  data: CertificateData
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (!canSharePngFile(file)) {
    return 'unsupported';
  }
  try {
    await navigator.share({
      title: '딸깍 삼국지 — 5분만에 천하통일',
      text: formatShareText(data),
      files: [file],
    });
    return 'shared';
  } catch (err) {
    if (isAbortError(err)) {
      return 'cancelled';
    }
    return 'unsupported';
  }
}

async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

export async function shareCertificateRecord(
  data: CertificateData
): Promise<'shared' | 'copied' | 'cancelled'> {
  const shareText = formatShareText(data);
  const title = '딸깍 삼국지 — 5분만에 천하통일';

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    if (typeof navigator.canShare === 'function') {
      try {
        const filename = getCertificateFilename(data.nickname);
        const blob = await generateCertificateBlob(data);
        const file = createPngFileSafe(blob, filename);
        if (canSharePngFile(file) && file) {
          await navigator.share({
            title,
            text: shareText,
            url: SHARE_URL,
            files: [file],
          });
          return 'shared';
        }
      } catch (fileErr) {
        if (isAbortError(fileErr)) {
          return 'cancelled';
        }
      }
    }

    try {
      await navigator.share({
        title,
        text: shareText,
        url: SHARE_URL,
      });
      return 'shared';
    } catch (err) {
      if (isAbortError(err)) {
        return 'cancelled';
      }
    }
  }

  await copyTextToClipboard(shareText);
  return 'copied';
}
