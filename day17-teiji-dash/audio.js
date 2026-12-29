/* #今日も定時で帰りたい 効果音（Web Audio API だけで合成） */
const Sound = (() => {
  const KEY = 'teijiDash.mute';
  let ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* 保存できない環境でも遊べる */ }

  // 最初の操作のあとで呼ぶ（ブラウザの自動再生制限のため）
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, at, dur, { type = 'sine', vol = 0.3, to = 0 } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(at, dur, { freq = 1200, q = 0.8, vol = 0.3, type = 'bandpass', to = 0 } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t);
  }

  let foot = 0;
  return {
    unlock,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* 同上 */ }
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    step() { foot ^= 1; tone(foot ? 230 : 190, 0, 0.07, { type: 'triangle', vol: 0.16, to: 110 }); },
    warn() { tone(1175, 0, 0.1, { vol: 0.22 }); tone(1568, 0.1, 0.2, { vol: 0.22 }); },
    warnSenior() { tone(620, 0, 0.1, { type: 'triangle', vol: 0.24 }); tone(780, 0.11, 0.16, { type: 'triangle', vol: 0.24 }); },
    notice() { tone(520, 0, 0.09, { type: 'triangle', vol: 0.26 }); tone(740, 0.09, 0.14, { type: 'triangle', vol: 0.26 }); },
    pop() { tone(420, 0, 0.11, { vol: 0.35, to: 900 }); },
    help() { [784, 988, 1319, 1568].forEach((f, i) => tone(f, i * 0.075, 0.32, { vol: 0.24 })); },
    charge(p) { tone(420 + p * 420, 0, 0.06, { type: 'triangle', vol: 0.1 }); },
    safe() { tone(880, 0, 0.08, { vol: 0.14 }); tone(1175, 0.07, 0.12, { vol: 0.14 }); },
    phone() { [0, 0.42].forEach((b) => { for (let i = 0; i < 7; i++) tone(i % 2 ? 1400 : 1120, b + i * 0.042, 0.045, { type: 'triangle', vol: 0.2 }); }); },
    gaan() { [330, 311, 294].forEach((f, i) => tone(f, i * 0.16, i === 2 ? 0.6 : 0.18, { type: 'triangle', vol: 0.34, to: i === 2 ? 220 : 0 })); noise(0, 0.12, { freq: 260, vol: 0.4 }); },
    ask() { tone(440, 0, 0.16, { type: 'triangle', vol: 0.28 }); tone(587, 0.18, 0.28, { type: 'triangle', vol: 0.28, to: 660 }); },
    happy() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.4, { vol: 0.22 })); },
    chat() { for (let i = 0; i < 8; i++) tone(260 + ((i * 97) % 140), i * 0.13, 0.09, { type: 'triangle', vol: 0.18 }); },
    chime() { [659, 523, 587, 392].forEach((f, i) => tone(f, i * 0.34, 0.6, { vol: 0.2 })); },
    punch() {
      noise(0, 0.07, { freq: 2200, vol: 0.5 }); tone(150, 0, 0.12, { type: 'square', vol: 0.22, to: 70 });
      noise(0.16, 0.09, { freq: 900, vol: 0.6 }); tone(1568, 0.34, 0.5, { vol: 0.18 });
    },
    stamp() { tone(140, 0, 0.14, { type: 'triangle', vol: 0.5, to: 60 }); noise(0, 0.05, { freq: 500, vol: 0.35 }); },
    page() { noise(0, 0.32, { freq: 900, to: 4200, q: 0.5, vol: 0.22 }); noise(0.2, 0.16, { freq: 3000, to: 1200, q: 0.5, vol: 0.12 }); }
  };
})();
