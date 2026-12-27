// Usage: node tools/room/prepare-sounds.mjs <assetDir>
// Cuts two CC0 field recordings into short seamless loops for public/room/.
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Mp3Encoder } from "@breezystack/lamejs";
import { chromium } from "playwright-core";

const RECORDINGS = {
  morning: "https://archive.org/download/pajarosenlaciudad/P%C3%A1jaros%20en%20la%20ciudad.mp3",
  night: "https://archive.org/download/Grillos_201902/Grillos.mp3",
};
const SAMPLE_RATE = 32000;
const soundDir = path.join(process.argv[2], "sounds");
await mkdir(soundDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();

for (const [name, url] of Object.entries(RECORDINGS)) {
  const source = path.join(soundDir, `${name}.mp3`);
  if (!(await access(source).then(() => true, () => false))) {
    await writeFile(source, Buffer.from(await (await fetch(url)).arrayBuffer()));
  }

  const encoded = await page.evaluate(async ({ data, sampleRate }) => {
    const LOOP = 24;
    const FADE = 2.5;
    const context = new OfflineAudioContext(1, sampleRate, sampleRate);
    const audio = await context.decodeAudioData(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer);
    const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
    const mono = channels[0].map((_, i) => channels.reduce((sum, channel) => sum + channel[i], 0) / channels.length);

    // The steadiest stretch loops best: no car or slammed door that comes back every 24 seconds.
    const loudness = Array.from({ length: Math.floor(mono.length / sampleRate) }, (_, second) => {
      let peak = 0;
      for (let i = second * sampleRate; i < (second + 1) * sampleRate; i += 1) peak = Math.max(peak, Math.abs(mono[i]));
      return peak;
    });
    const span = Math.ceil(LOOP + FADE);
    let best = { score: Infinity, start: 0 };
    for (let start = 3; start + span < loudness.length - 3; start += 1) {
      const part = loudness.slice(start, start + span);
      const mean = part.reduce((a, b) => a + b, 0) / span;
      const score = Math.max(...part) / mean;
      if (score < best.score) best = { score, start };
    }

    const from = best.start * sampleRate;
    const length = LOOP * sampleRate;
    const fade = FADE * sampleRate;
    const loop = new Float32Array(length);
    for (let i = 0; i < length; i += 1) {
      const head = mono[from + i];
      if (i >= fade) loop[i] = head;
      else {
        const t = (i / fade) * (Math.PI / 2);
        loop[i] = head * Math.sin(t) + mono[from + length + i] * Math.cos(t);
      }
    }
    const peak = loop.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    const samples = Int16Array.from(loop, (value) => (value / peak) * 0.8 * 32767);
    let binary = "";
    new Uint8Array(samples.buffer).forEach((byte) => { binary += String.fromCharCode(byte); });
    return { start: best.start, score: best.score, samples: btoa(binary) };
  }, { data: (await readFile(source)).toString("base64"), sampleRate: SAMPLE_RATE });

  const bytes = Buffer.from(encoded.samples, "base64");
  const samples = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
  const encoder = new Mp3Encoder(1, SAMPLE_RATE, 56);
  const mp3 = Buffer.concat([Buffer.from(encoder.encodeBuffer(samples)), Buffer.from(encoder.flush())]);
  await writeFile(`public/room/${name}.mp3`, mp3);
  console.log(name, `from ${encoded.start}s, peak/mean ${encoded.score.toFixed(2)}, ${Math.round(mp3.length / 1024)} KB`);
}
await browser.close();
