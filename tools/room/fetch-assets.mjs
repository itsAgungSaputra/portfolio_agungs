// Usage: node tools/room/fetch-assets.mjs <assetDir>
// Downloads the CC0 textures the room is built from. See tools/room/README.md.
import { createHash } from "node:crypto";
import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";

const outDir = process.argv[2];
const TEXTURES = ["oak_veneer_01", "painted_plaster_wall", "rough_linen", "plastered_wall_04", "worn_corrugated_iron"];
const MAPS = { Diffuse: "diff", nor_gl: "nor", Rough: "rough" };

const getFiles = (asset) => fetch(`https://api.polyhaven.com/files/${asset}`).then((response) => response.json());

const save = async (relativePath, { url, md5 }) => {
  const target = path.resolve(outDir, relativePath);
  if (!target.startsWith(path.resolve(outDir) + path.sep)) throw new Error(`Refusing to write outside ${outDir}: ${relativePath}`);
  if (await access(target).then(() => true, () => false)) return;
  const bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
  if (createHash("md5").update(bytes).digest("hex") !== md5) throw new Error(`Checksum mismatch: ${url}`);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
  console.log(relativePath, bytes.length);
};

const fetchTexture = async (asset) => {
  const files = await getFiles(asset);
  await Promise.all(
    Object.entries(MAPS).map(([map, suffix]) => save(`${asset}/${suffix}.jpg`, files[map]["1k"].jpg)),
  );
};

await Promise.all(TEXTURES.map(fetchTexture));
