# Room pipeline

The 3D room is generated, not hand-modelled, so every change goes through these scripts.

1. `node tools/room/fetch-assets.mjs <assetDir>` downloads the source models and textures.
2. `node tools/room/prepare-textures.mjs <assetDir>` tints them and draws the notes and book spines.
3. `blender -b -P tools/room/build.py -- --assets <assetDir> --work <workDir>` builds the room and bakes its light.
   Add `--preview all` for quick stills without baking.
4. `node tools/room/pack.mjs <workDir>` compresses the result into `public/room/`.

5. `node tools/room/prepare-sounds.mjs <assetDir>` cuts the two street sounds into loops.

Built with Blender 4.2 LTS. Keep `<assetDir>` and `<workDir>` outside the repository.

## Licences

Scans come from [Poly Haven](https://polyhaven.com) under CC0: `oak_veneer_01`, `painted_plaster_wall`,
`rough_linen`, `plastered_wall_04`, `worn_corrugated_iron`. The sounds are
[Pájaros en la ciudad](https://archive.org/details/pajarosenlaciudad) and
[Grillos](https://archive.org/details/Grillos_201902), also CC0. Everything else is made by `furnish.py` and `prepare-textures.mjs`.
