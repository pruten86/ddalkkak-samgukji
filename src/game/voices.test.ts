import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ALL_PLAYABLE_FACTIONS, AMBUSH_FACTIONS } from './data';
import { AMBUSH_TAUNT_LINES, LORD_DIALOGUES, LUZHI_DIALOGUES } from './portraits';
import { sound } from './sound';
import {
  DEFAULT_VOICE_DELAY_MS,
  DRAMATIC_VOICE_DELAY_MS,
  FACTION_SPEED_OFFSET,
  UNIFY_VOICE_DELAY_MS,
  UNIFY_VOICE_PLAYBACK_RATE,
  VOICE_LINES,
  VOICE_PLAYBACK_RATE,
  getVoiceAssetUrl,
  getVoiceLine,
  getVoicePlaybackRate,
  playVoice,
  preloadScenarioVoices,
  resetVoicesForTest,
  stopVoice,
  type VoiceEvent,
  type VoicedFactionId,
} from './voices';

class MockAudioElement {
  static instances: MockAudioElement[] = [];
  static failMp3 = false;
  static failWav = false;
  static resetRateDuringPlay = false;

  src: string;
  volume = 1;
  currentTime = 0;
  preload = 'none';
  playbackRate = 1.0;
  defaultPlaybackRate = 1.0;
  preservesPitch = false;
  mozPreservesPitch = false;
  webkitPreservesPitch = false;
  onloadedmetadata: (() => void) | null = null;
  onplay: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onended: (() => void) | null = null;
  playCalls = 0;
  pauseCalls = 0;

  constructor(src = '') {
    this.src = src;
    MockAudioElement.instances.push(this);
  }

  play(): Promise<void> {
    this.playCalls += 1;
    this.currentTime = 0.42;
    if (MockAudioElement.resetRateDuringPlay) {
      // Simulate browsers that reset playbackRate to 1.0 when media starts loading/playing
      this.playbackRate = 1.0;
    }
    const cleanPath = this.src.split('?')[0];
    if (MockAudioElement.failMp3 && cleanPath.endsWith('.mp3')) {
      if (this.onerror) {
        this.onerror();
      }
      return Promise.reject(new Error('Failed to load MP3'));
    }
    if (MockAudioElement.failWav && cleanPath.endsWith('.wav')) {
      if (this.onerror) {
        this.onerror();
      }
      return Promise.reject(new Error('Failed to load WAV'));
    }
    if (this.onloadedmetadata) {
      this.onloadedmetadata();
    }
    if (this.onplay) {
      this.onplay();
    }
    return Promise.resolve();
  }

  pause(): void {
    this.pauseCalls += 1;
  }
}

function setupMockAudioEnv() {
  MockAudioElement.instances = [];
  MockAudioElement.failMp3 = false;
  MockAudioElement.failWav = false;
  MockAudioElement.resetRateDuringPlay = false;
  sound.resetForTest();
  resetVoicesForTest();
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    Audio: MockAudioElement,
  };
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

test('VOICE_LINES defines all 79 canonical Korean lines across 15 characters (including 15 unify proclamations) and matches public/voices/*.mp3 assets', () => {
  const playableBattleEvents: VoiceEvent[] = ['start', 'victory', 'fire', 'defeat'];
  let count = 0;

  for (const fid of ALL_PLAYABLE_FACTIONS) {
    for (const ev of playableBattleEvents) {
      const line = getVoiceLine(fid, ev);
      assert.ok(line && line.length > 5, `Missing VOICE_LINES.${fid}.${ev}`);
      count += 1;

      // Verify battle line exists inside LORD_DIALOGUES for that warlord
      const allLordLines = Object.values(LORD_DIALOGUES[fid]).flat();
      assert.ok(
        allLordLines.includes(line),
        `VOICE_LINES.${fid}.${ev} ("${line}") should match LORD_DIALOGUES.${fid}`
      );
    }

    const unifyLine = getVoiceLine(fid, 'unify');
    assert.ok(unifyLine && unifyLine.length > 10, `Missing VOICE_LINES.${fid}.unify`);
    assert.ok(!unifyLine.includes('원문을 여기에 입력'), `Placeholder left in VOICE_LINES.${fid}.unify`);
    count += 1;
  }

  for (const boss of ['lubu', 'yellow_turban', 'yuanshu', 'menghuo'] as const) {
    const line = getVoiceLine(boss, 'appear');
    assert.ok(line && line.length > 5, `Missing VOICE_LINES.${boss}.appear`);
    assert.equal(AMBUSH_TAUNT_LINES[boss].againstPlayer, `“${line}”`);
    assert.equal(AMBUSH_TAUNT_LINES[boss].againstRival, `“${line}”`);
    count += 1;
  }

  const luzhiEvents: Array<keyof typeof LUZHI_DIALOGUES> = [
    'appear',
    'attack',
    'fire',
    'defend',
    'unify',
  ];
  for (const ev of luzhiEvents) {
    const line = getVoiceLine('luzhi', ev);
    assert.equal(line, LUZHI_DIALOGUES[ev]);
    count += 1;
  }
  assert.equal(AMBUSH_TAUNT_LINES.luzhi.againstPlayer, `“${VOICE_LINES.luzhi.appear}”`);
  assert.equal(AMBUSH_TAUNT_LINES.luzhi.againstRival, `“${VOICE_LINES.luzhi.appear}”`);

  assert.equal(count, 79);
  assert.equal(AMBUSH_FACTIONS.length, 5);
  assert.equal(getVoiceLine('neutral', 'start'), undefined);
  assert.equal(getVoiceLine('neutral', 'unify'), undefined);

  // Verify every one of the 79 MP3 files exists in public/voices/
  const voicesDir = path.resolve(process.cwd(), 'public/voices');
  for (const [fid, events] of Object.entries(VOICE_LINES) as Array<
    [VoicedFactionId, Partial<Record<VoiceEvent, string>>]
  >) {
    for (const ev of Object.keys(events) as VoiceEvent[]) {
      const mp3Path = path.join(voicesDir, `${fid}_${ev}.mp3`);
      assert.ok(fs.existsSync(mp3Path), `Expected voice MP3 at ${mp3Path}`);
      const stat = fs.statSync(mp3Path);
      assert.ok(stat.size > 1000, `Expected non-empty MP3 at ${mp3Path}`);
    }
  }
});

test('playVoice enforces single-channel playback by canceling pending timers and stopping active audio', async () => {
  setupMockAudioEnv();

  // Schedule first voice with 60ms delay, then immediately supersede with another
  playVoice('wei', 'start', 60);
  playVoice('shu', 'start', 0);

  // Wait past 60ms to ensure canceled wei_start timer never fires
  await wait(80);
  assert.equal(MockAudioElement.instances.length, 1);
  assert.equal(MockAudioElement.instances[0].src, '/voices/shu_start.mp3');
  assert.equal(MockAudioElement.instances[0].playCalls, 1);
  assert.equal(MockAudioElement.instances[0].volume, 1.0);

  // Triggering a new voice stops currently playing shu_start immediately
  const firstAudio = MockAudioElement.instances[0];
  playVoice('wu', 'fire', 0);
  assert.equal(firstAudio.pauseCalls, 1);
  assert.equal(firstAudio.currentTime, 0);
  assert.equal(MockAudioElement.instances.length, 2);
  assert.equal(MockAudioElement.instances[1].src, '/voices/wu_fire.mp3');
});

test('mute state blocks playVoice and toggling mute ON immediately stops active or scheduled voice', async () => {
  setupMockAudioEnv();

  playVoice('lubu', 'appear', 0);
  assert.equal(MockAudioElement.instances.length, 1);
  const playingAudio = MockAudioElement.instances[0];

  // Also schedule a delayed voice? No, let's mute while playingAudio is active:
  sound.toggleMute();
  assert.equal(sound.isMuted(), true);
  assert.equal(playingAudio.pauseCalls, 1);
  assert.equal(playingAudio.currentTime, 0);

  // Calling playVoice while muted does nothing
  playVoice('luzhi', 'attack', 0);
  playVoice('luzhi', 'fire', 20);
  await wait(35);
  assert.equal(MockAudioElement.instances.length, 1);

  // Unmute, schedule delayed voice, then mute before delay expires
  sound.setMuted(false);
  playVoice('luzhi', 'defend', 50);
  sound.setMuted(true);
  await wait(70);
  assert.equal(MockAudioElement.instances.length, 1);
});

test('playVoice falls back from .mp3 to .wav on load failure and fails silently when both are missing', async () => {
  setupMockAudioEnv();
  MockAudioElement.failMp3 = true;
  MockAudioElement.failWav = false;

  playVoice('zhugeliang', 'fire', 0);
  await wait(10);

  assert.equal(MockAudioElement.instances.length, 2);
  assert.equal(MockAudioElement.instances[0].src, '/voices/zhugeliang_fire.mp3');
  assert.equal(MockAudioElement.instances[1].src, '/voices/zhugeliang_fire.wav');
  assert.equal(MockAudioElement.instances[1].playCalls, 1);

  // Both .mp3 and .wav missing -> zero unhandled errors
  MockAudioElement.instances = [];
  MockAudioElement.failMp3 = true;
  MockAudioElement.failWav = true;
  playVoice('missing_lord', 'start', 0);
  await wait(15);
  assert.equal(MockAudioElement.instances.length, 2);
  stopVoice();
});

test('preloadScenarioVoices preloads only lobby start voices in lobby and only chosen lord + boss voices in battle', () => {
  setupMockAudioEnv();

  // Lobby (three_kingdoms): 3 playable start voices only (NOT 64!)
  preloadScenarioVoices('three_kingdoms');
  assert.equal(MockAudioElement.instances.length, 3);
  assert.ok(MockAudioElement.instances.every((a) => a.preload === 'auto'));

  // Calling again on same lobby scenario performs 0 duplicate preloads
  preloadScenarioVoices('three_kingdoms');
  assert.equal(MockAudioElement.instances.length, 3);

  // Entering battle as shu in three_kingdoms: shu_victory, shu_fire, shu_defeat, shu_unify + lubu_appear (shu_start already cached) = 5 new files
  preloadScenarioVoices('three_kingdoms', 'shu');
  assert.equal(MockAudioElement.instances.length, 3 + 5);
  assert.ok(MockAudioElement.instances.some((a) => a.src === '/voices/shu_unify.mp3'));
  assert.ok(MockAudioElement.instances.some((a) => a.src === '/voices/lubu_appear.mp3'));

  // Entering battle as lubu in if_chaos: lubu 5 voices + luzhi 5 voices = 10 new files
  preloadScenarioVoices('if_chaos', 'lubu');
  assert.equal(MockAudioElement.instances.length, 8 + 10);
  assert.ok(MockAudioElement.instances.some((a) => a.src === '/voices/lubu_unify.mp3'));
  assert.ok(MockAudioElement.instances.some((a) => a.src === '/voices/luzhi_unify.mp3'));
});

test('getVoicePlaybackRate and playVoice enforce pitch-preserving 1.25x base, 1.30x calm-warlord boost, and 1.15x unify speed across browser play() resets', async () => {
  setupMockAudioEnv();

  assert.equal(VOICE_PLAYBACK_RATE, 1.25);
  assert.equal(UNIFY_VOICE_PLAYBACK_RATE, 1.15);
  assert.equal(DEFAULT_VOICE_DELAY_MS, 15);
  assert.equal(DRAMATIC_VOICE_DELAY_MS, 20);
  assert.equal(UNIFY_VOICE_DELAY_MS, 200);

  const boostedLords: VoicedFactionId[] = [
    'zhugeliang',
    'simayi',
    'yuanshao',
    'yellow_turban',
    'luzhi',
  ];
  for (const fid of boostedLords) {
    assert.equal(FACTION_SPEED_OFFSET[fid], 0.05);
    assert.equal(getVoicePlaybackRate(fid), 1.3);
    assert.equal(getVoicePlaybackRate(fid, 'unify'), 1.15);
  }

  const baseLords: VoicedFactionId[] = [
    'wei',
    'shu',
    'wu',
    'lubu',
    'dongzhuo',
    'sunjian',
    'sunce',
    'yuanshu',
    'menghuo',
  ];
  for (const fid of baseLords) {
    assert.equal(FACTION_SPEED_OFFSET[fid], undefined);
    assert.equal(getVoicePlaybackRate(fid), 1.25);
    assert.equal(getVoicePlaybackRate(fid, 'unify'), 1.15);
  }

  // Lu Xun uses pre-mastered atempo MP3 assets (1.05x combat / 1.0x unify) and cache-busting query tag
  assert.equal(FACTION_SPEED_OFFSET.luxun, -0.2);
  assert.equal(getVoicePlaybackRate('luxun'), 1.05);
  assert.equal(getVoicePlaybackRate('luxun', 'unify'), 1.0);
  assert.equal(getVoiceAssetUrl('luxun_start', 'mp3'), '/voices/luxun_start.mp3?v=241');
  assert.equal(getVoiceAssetUrl('wei_start', 'mp3'), '/voices/wei_start.mp3');

  // Simulate browsers resetting playbackRate = 1.0 inside play()
  MockAudioElement.resetRateDuringPlay = true;

  playVoice('wei', 'start', 0);
  await wait(5);
  const weiAudio = MockAudioElement.instances[0];
  assert.equal(weiAudio.preservesPitch, true);
  assert.equal(weiAudio.mozPreservesPitch, true);
  assert.equal(weiAudio.webkitPreservesPitch, true);
  assert.equal(weiAudio.defaultPlaybackRate, 1.25);
  assert.equal(weiAudio.playbackRate, 1.25);

  playVoice('simayi', 'victory', 0);
  await wait(5);
  const simayiAudio = MockAudioElement.instances[1];
  assert.equal(simayiAudio.preservesPitch, true);
  assert.equal(simayiAudio.mozPreservesPitch, true);
  assert.equal(simayiAudio.webkitPreservesPitch, true);
  assert.equal(simayiAudio.defaultPlaybackRate, 1.3);
  assert.equal(simayiAudio.playbackRate, 1.3);

  // Verify default delayMs (15ms) triggers swiftly without waiting 100ms+
  playVoice('luzhi', 'fire');
  assert.equal(MockAudioElement.instances.length, 2); // still scheduled at t=0ms
  await wait(30);
  assert.equal(MockAudioElement.instances.length, 3);
  assert.equal(MockAudioElement.instances[2].src, '/voices/luzhi_fire.mp3');
  assert.equal(MockAudioElement.instances[2].playbackRate, 1.3);
  assert.equal(MockAudioElement.instances[2].preservesPitch, true);

  // Verify unify event uses 1.15x pitch-preserving rate even for calm-warlord-boosted lords
  playVoice('luzhi', 'unify', 0);
  await wait(5);
  const luzhiUnifyAudio = MockAudioElement.instances[3];
  assert.equal(luzhiUnifyAudio.src, '/voices/luzhi_unify.mp3');
  assert.equal(luzhiUnifyAudio.preservesPitch, true);
  assert.equal(luzhiUnifyAudio.defaultPlaybackRate, 1.15);
  assert.equal(luzhiUnifyAudio.playbackRate, 1.15);
});

