// PRISM DIVE — synthesised WebAudio effects only. No audio files, no
// network. The context is created lazily on the first user gesture; every
// call is a no-op while muted, so screenshot staging stays silent.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
  }

  return {
    setMuted(m) { muted = !!m; },
    unlock() { if (!muted) ensure(); },
    /** Catch blip: pitch climbs with the chain, deeper when caught deep. */
    catch(chain, deep) {
      const base = 420 * (1 + Math.min(chain, 12) * 0.055);
      tone(base, 0.12, 'sine', 0.22, base * 1.6);
      if (deep) tone(base * 2, 0.14, 'triangle', 0.14, base * 2.4);
    },
    /** A new colour breaks the chain: a soft thunk. */
    mismatch() { tone(180, 0.12, 'square', 0.10, 120); },
    /** Near miss: a bright tick. */
    nearMiss() { tone(1250, 0.05, 'sine', 0.12); },
    /** Shard impact: noise crash plus a low saw. */
    shard() {
      noise(0.3, 0.3, 900);
      tone(160, 0.35, 'sawtooth', 0.2, 55);
    },
    hurt() { tone(220, 0.18, 'square', 0.14, 110); },
    /** Wave up: a quick rising arpeggio. */
    wave() {
      [523, 659, 784].forEach((f, i) => {
        setTimeout(() => tone(f, 0.12, 'triangle', 0.16), i * 70);
      });
    },
    start() {
      [392, 523, 659].forEach((f, i) => {
        setTimeout(() => tone(f, 0.12, 'triangle', 0.16), i * 60);
      });
    },
    over() {
      [392, 330, 262, 196].forEach((f, i) => {
        setTimeout(() => tone(f, 0.22, 'triangle', 0.18), i * 130);
      });
    },
  };
}
