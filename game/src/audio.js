// Synth sound effects and the quiet pad underneath, all WebAudio, no audio
// files. One job: every sound the game makes. Sound starts only after the
// first user gesture, as browsers require; M mutes everything.

const PLUCK_BASE = 523.25; // C5; each streak step climbs a semitone.
const PETAL_CHORD = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6.
const PAD_NOTES = [130.81, 196.0, 261.63]; // C3 G3 C4, detuned triangles.

/** Create the sound engine. Call unlock() from a user gesture first. */
export function createAudio() {
  let ctx = null;
  let master = null;
  let padNodes = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, when, dur, type, peak) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  function startPad() {
    if (padNodes || !ctx) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    gain.connect(master);
    const oscs = PAD_NOTES.map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = i === 1 ? 4 : -3;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    padNodes = { gain, oscs, lfo };
  }

  return {
    /** Arm audio from a user gesture; safe to call repeatedly. */
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      startPad();
    },
    /** Soft pluck when pollen is eaten; pitch climbs with the streak. */
    pluck(streak) {
      if (!ensure() || ctx.state !== 'running') return;
      const steps = Math.min(Math.max(streak - 1, 0), 8);
      tone(PLUCK_BASE * Math.pow(2, steps / 12), ctx.currentTime, 0.28, 'triangle', 0.22);
    },
    /** Bright chord for a golden moonpetal. */
    petal() {
      if (!ensure() || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      PETAL_CHORD.forEach((freq, i) => tone(freq, now + i * 0.05, 0.7, 'sine', 0.16));
    },
    /** Low thud when a bat lands a hit. */
    thud() {
      if (!ensure() || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      tone(98, now, 0.3, 'sine', 0.5);
      tone(65.41, now + 0.02, 0.34, 'triangle', 0.3);
    },
    /** Short rising blip when the wave goes up. */
    waveUp() {
      if (!ensure() || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      tone(392, now, 0.16, 'sine', 0.14);
      tone(587.33, now + 0.09, 0.22, 'sine', 0.14);
    },
    /** Toggle mute; returns the new muted state. */
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
