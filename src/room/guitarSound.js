// Karplus-Strong: a burst of noise fed through a short, slightly damped delay
// line decays the way a plucked string does. No audio files needed.
const DECAY = 0.9985;
// How much each pass dulls the string, from 0 (none) to 0.5 (nylon). Steel stays bright.
const DULLING = 0.24;
// Plucking near the bridge cancels some overtones, which gives the attack its shape.
const PICK_POSITION = 0.14;
const SECONDS = 3.4;

export const guitarStrings = [
  { note: "E2", frequency: 82.41 },
  { note: "A2", frequency: 110 },
  { note: "D3", frequency: 146.83 },
  { note: "G3", frequency: 196 },
  { note: "B3", frequency: 246.94 },
  { note: "E4", frequency: 329.63 },
];

let audioContext;
const buffers = new Map();

const createPluck = (frequency) => {
  const { sampleRate } = audioContext;
  const buffer = audioContext.createBuffer(1, sampleRate * SECONDS, sampleRate);
  const samples = buffer.getChannelData(0);
  const period = Math.round(sampleRate / frequency);

  const noise = Float32Array.from({ length: period }, () => Math.random() * 2 - 1);
  const pickDelay = Math.max(1, Math.round(period * PICK_POSITION));
  for (let i = 0; i < period; i += 1) {
    samples[i] = (noise[i] - noise[(i - pickDelay + period) % period]) * 0.5;
  }
  for (let i = period; i < samples.length; i += 1) {
    const previous = samples[Math.max(0, i - period - 1)];
    samples[i] = DECAY * ((1 - DULLING) * samples[i - period] + DULLING * previous);
  }
  return buffer;
};

export const pluckString = (frequency) => {
  audioContext ??= new AudioContext();
  audioContext.resume();
  if (!buffers.has(frequency)) buffers.set(frequency, createPluck(frequency));

  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();
  source.buffer = buffers.get(frequency);
  gain.gain.setValueAtTime(0.5, audioContext.currentTime);
  gain.gain.linearRampToValueAtTime(0, audioContext.currentTime + SECONDS);
  source.connect(gain).connect(audioContext.destination);
  source.start();
};
