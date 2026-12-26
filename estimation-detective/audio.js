// 估算侦探社 · Web Audio 合成音效（无音频文件）
// 事件表见 design/audio-events.json：上行音=好，下行音=坏；每输入必有声。
let ctx = null, master = null, muted = false;

export function unlock() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.4, at = 0, freq = 900 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
const jitter = () => 1 + (Math.random() * 0.06 - 0.03); // ±50 音分微变，避免重复音完全相同

export const sfx = {
  ui() { tone(900 * jitter(), 0.04, { type: 'square', vol: 0.05 }); },                                  // 每次输入的 UI tick
  judgeOk() { tone(660 * jitter(), 0.09, { type: 'sine', vol: 0.16 }); tone(880 * jitter(), 0.12, { type: 'sine', vol: 0.13, at: 0.07 }); },
  grab() { [523, 659, 784].forEach((f, i) => tone(f * jitter(), 0.16, { type: 'triangle', vol: 0.16, at: i * 0.05 })); }, // 抓到Bug
  toolRight() { tone(784 * jitter(), 0.1, { type: 'sine', vol: 0.15 }); tone(1046 * jitter(), 0.14, { type: 'sine', vol: 0.13, at: 0.08 }); },
  toolWrong() { tone(300 * jitter(), 0.18, { type: 'sine', vol: 0.12, slide: 0.8 }); },
  release() { tone(330 * jitter(), 0.25, { type: 'triangle', vol: 0.16, slide: 0.6 }); },               // 放走Bug（下行）
  wrongJudge() { tone(220 * jitter(), 0.3, { type: 'sawtooth', vol: 0.1, slide: 0.7 }); },             // 冤枉（下行）
  bombTick() { tone(1150 * jitter(), 0.04, { type: 'square', vol: 0.07 }); },                          // 最后5秒心跳
  explosion() { noise(0.5, { vol: 0.85, freq: 480 }); tone(90, 0.4, { type: 'triangle', vol: 0.4, slide: 0.5 }); },
  comboUp() { [659, 830, 988].forEach((f, i) => tone(f * jitter(), 0.1, { type: 'sine', vol: 0.12, at: i * 0.055 })); }, // 连对爬升
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f * jitter(), 0.32, { type: 'triangle', vol: 0.2, at: i * 0.12 })); },
  fail() { [392, 370, 349, 262].forEach((f, i) => tone(f * jitter(), 0.4, { type: 'triangle', vol: 0.18, at: i * 0.15 })); },
  stamp() { noise(0.12, { vol: 0.5, freq: 700 }); tone(140 * jitter(), 0.15, { type: 'triangle', vol: 0.35 }); }, // 盖章
  xiaosuanHum() { tone(198 * jitter(), 0.14, { type: 'sine', vol: 0.08 }); tone(247 * jitter(), 0.12, { type: 'sine', vol: 0.07, at: 0.12 }); }, // 小算哼歌
};
