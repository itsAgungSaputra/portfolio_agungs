// Usage: node tools/room/pack.mjs <workDir>
// Compresses the Blender output into public/room/, with a lighter set for phones.
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const workDir = process.argv[2];
const outDir = "public/room";
// Phones get smaller pictures and fewer triangles; `keep` is the share of triangles to aim for.
const VARIANTS = { "": { texture: 1024, lightmap: 2048, keep: 1 }, "-small": { texture: 512, lightmap: 1024, keep: 0.45 } };

await mkdir(outDir, { recursive: true });
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});

const packModel = async (suffix, { texture, keep }) => {
  const document = await io.read(path.join(workDir, "room.glb"));
  document.setLogger(new Logger(Logger.Verbosity.ERROR));
  await document.transform(
    dedup(),
    weld(),
    ...(keep < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio: keep, error: 0.0006 })] : []),
    prune({ keepAttributes: true }),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [texture, texture], quality: 80 }),
    // Lightmap islands are a few texels apart, so texture coordinates keep extra precision.
    meshopt({ encoder: MeshoptEncoder, level: "medium", quantizeTexcoord: 14 }),
  );
  await io.write(path.join(outDir, `room${suffix}.glb`), document);
};

const packImage = async (name, suffix, size) => {
  const image = sharp(path.join(workDir, `${name}.png`)).removeAlpha();
  if (size) image.resize(size, size, { withoutEnlargement: true });
  await image.webp({ quality: suffix ? 90 : 96, smartSubsample: true }).toFile(path.join(outDir, `${name}${suffix}.webp`));
};

// Blender centres panoramas on -z, three.js on +x: a quarter turn to the left.
const packReflection = async (name) => {
  const source = path.join(workDir, `${name}.png`);
  const { width, height } = await sharp(source).metadata();
  const quarter = width / 4;
  const [left, rest] = await Promise.all([
    sharp(source).extract({ left: 0, top: 0, width: quarter, height }).toBuffer(),
    sharp(source).extract({ left: quarter, top: 0, width: width - quarter, height }).toBuffer(),
  ]);
  await sharp({ create: { width, height, channels: 3, background: "#000" } })
    .composite([{ input: rest, left: 0, top: 0 }, { input: left, left: width - quarter, top: 0 }])
    .webp({ quality: 85 })
    .toFile(path.join(outDir, `${name}.webp`));
};

const images = (await readdir(workDir))
  .filter((file) => /^(shell|near|far)-(day|night)\.png$/.test(file))
  .map((file) => path.parse(file).name);

await Promise.all([
  ...Object.entries(VARIANTS).flatMap(([suffix, sizes]) => [
    packModel(suffix, sizes),
    ...images.map((name) => packImage(name, suffix, sizes.lightmap)),
  ]),
  // From indoors the street is always a little out of focus.
  sharp(path.join(workDir, "outside.png")).removeAlpha().blur(1.6).webp({ quality: 80 }).toFile(path.join(outDir, "outside.webp")),
  packReflection("reflection-day"),
  packReflection("reflection-night"),
]);

for (const suffix of Object.keys(VARIANTS)) {
  const files = [`room${suffix}.glb`, ...images.map((name) => `${name}${suffix}.webp`), "reflection-day.webp", "reflection-night.webp", "outside.webp"];
  const sizes = await Promise.all(files.map(async (file) => (await stat(path.join(outDir, file))).size));
  files.forEach((file, index) => console.log(file, `${Math.round(sizes[index] / 1024)} KB`));
  console.log(`total${suffix}: ${(sizes.reduce((sum, size) => sum + size, 0) / 1048576).toFixed(2)} MB`);
}
