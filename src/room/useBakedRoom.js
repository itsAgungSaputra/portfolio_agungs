import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { EquirectangularReflectionMapping, MathUtils, SRGBColorSpace } from "three";
import { applyBakedLight, LIGHT_RANGE } from "./lightmaps";

const HIGHLIGHT = "#D97706";
const SWITCH_SPEED = 14;
// A camera would open up for the shaded room by day and less so for lamplight.
const EXPOSURE = { day: 1.75, night: 1.25 };
const GLOWING_MATERIALS = { bulb: 7 };
const SWAYING_PART = { name: "curtain", reach: 0.022 };

const isSmallDevice = () => Math.min(window.innerWidth, window.innerHeight) < 600 || navigator.deviceMemory <= 2;
const suffix = isSmallDevice() ? "-small" : "";

const MODEL_URL = `/room/room${suffix}.glb`;
const lightmapUrl = (atlas, light) => `/room/${atlas}-${light}${suffix}.webp`;
const TEXTURE_URLS = {
  shellDay: lightmapUrl("shell", "day"),
  shellNight: lightmapUrl("shell", "night"),
  nearDay: lightmapUrl("near", "day"),
  nearNight: lightmapUrl("near", "night"),
  farDay: lightmapUrl("far", "day"),
  farNight: lightmapUrl("far", "night"),
  reflectionDay: "/room/reflection-day.webp",
  reflectionNight: "/room/reflection-night.webp",
};

const prepareTextures = (textures) => {
  Object.entries(textures).forEach(([name, texture]) => {
    texture.colorSpace = SRGBColorSpace;
    if (name.startsWith("reflection")) {
      texture.mapping = EquirectangularReflectionMapping;
    } else {
      texture.flipY = false;
      texture.channel = 1;
    }
    texture.needsUpdate = true;
  });
  return textures;
};

export const getMeshes = (part) => {
  const meshes = [];
  part.traverse((child) => child.isMesh && meshes.push(child));
  return meshes;
};

/** Returns the room's parts by name, sharing one day/night blend. */
export const useBakedRoom = (isDark, isMoving) => {
  const { scene } = useGLTF(MODEL_URL, false);
  const loaded = useTexture(TEXTURE_URLS);
  const textures = useMemo(() => prepareTextures(loaded), [loaded]);
  const { gl, invalidate } = useThree();
  const nightAmount = useMemo(() => ({ value: isDark ? 1 : 0 }),
    // The blend starts settled; later changes are animated below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []);

  const swayTime = useMemo(() => ({ value: 0 }), []);

  const parts = useMemo(() => {
    const sharpness = Math.min(8, gl.capabilities.getMaxAnisotropy());
    // Mounting a part moves it out of its parent, so work on a copy and keep the cached scene whole.
    const byName = Object.fromEntries(scene.clone().children.map((part) => [part.name, part]));
    Object.values(byName).forEach((part) => {
      const { atlas } = part.userData;
      getMeshes(part).forEach((mesh) => {
        mesh.material = mesh.material.clone();
        mesh.material.emissive.set(HIGHLIGHT);
        mesh.material.emissiveIntensity = 0;
        [mesh.material.map, mesh.material.normalMap].forEach((texture) => {
          if (texture) texture.anisotropy = sharpness;
        });
        applyBakedLight(mesh.material, {
          day: textures[`${atlas}Day`],
          night: textures[`${atlas}Night`],
          nightAmount,
          glow: GLOWING_MATERIALS[mesh.material.name],
          sway: part.name === SWAYING_PART.name ? SWAYING_PART.reach : 0,
          swayTime,
        });
      });
    });
    return byName;
  }, [scene, textures, nightAmount, swayTime, gl]);

  useEffect(() => {
    const light = isDark ? "night" : "day";
    Object.values(parts).flatMap(getMeshes).forEach(({ material }) => {
      material.envMap = isDark ? textures.reflectionNight : textures.reflectionDay;
      material.envMapIntensity = LIGHT_RANGE[light];
    });
    invalidate();
  }, [parts, textures, isDark, invalidate]);

  useFrame((_, delta) => {
    if (isMoving) swayTime.value = performance.now() / 1000;
    gl.toneMappingExposure = MathUtils.lerp(EXPOSURE.day, EXPOSURE.night, nightAmount.value);
    const target = isDark ? 1 : 0;
    if (nightAmount.value === target) return;
    const next = MathUtils.damp(nightAmount.value, target, SWITCH_SPEED, Math.min(delta, 1 / 20));
    nightAmount.value = Math.abs(next - target) < 0.004 ? target : next;
    invalidate();
  });

  return parts;
};
