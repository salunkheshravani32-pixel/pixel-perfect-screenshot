// Tiny synthesised sound effects — no audio files needed.
type SoundName = "sale" | "buy" | "level" | "reward" | "error";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

const TUNES: Record<SoundName, { notes: number[]; step: number; type: OscillatorType }> = {
  sale: { notes: [988, 1319], step: 0.07, type: "triangle" },
  buy: { notes: [440, 554], step: 0.06, type: "sine" },
  level: { notes: [523, 659, 784, 1047], step: 0.11, type: "triangle" },
  reward: { notes: [659, 880, 1175], step: 0.09, type: "triangle" },
  error: { notes: [220, 185], step: 0.09, type: "sawtooth" },
};

export function playSound(name: SoundName) {
  try {
    const a = audio();
    if (!a) return;
    const tune = TUNES[name];
    tune.notes.forEach((freq, i) => {
      const osc = a.createOscillator();
      const gain = a.createGain();
      const start = a.currentTime + i * tune.step;
      osc.type = tune.type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tune.step * 1.8);
      osc.connect(gain).connect(a.destination);
      osc.start(start);
      osc.stop(start + tune.step * 2);
    });
  } catch {
    // Sound is a nicety; never let it break the game.
  }
}
