import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry } from "three";

const AMOUNT = 170;
// The window opening and the sun, from tools/room/furnish.py and bake.py
const WINDOW = { x: -1.55, z: [0.04, 0.76], y: [0.78, 2.0] };
const SUN = [1.3, -1.05, -0.42];

const vertexShader = /* glsl */ `
attribute float seed;
uniform float time;
uniform float pixels;
varying float shine;
void main() {
  vec3 spot = position;
  float slow = time * 0.05;
  spot += 0.09 * vec3(sin(slow * 2.1 + seed * 40.0), sin(slow * 1.7 + seed * 71.0), cos(slow * 1.9 + seed * 23.0));
  // Specks catch the light and lose it again as they tumble.
  shine = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(time * (0.35 + seed * 0.5) + seed * 90.0), 3.0);
  vec4 seen = modelViewMatrix * vec4(spot, 1.0);
  gl_Position = projectionMatrix * seen;
  gl_PointSize = clamp((0.0022 + 0.0026 * fract(seed * 17.0)) * pixels / -seen.z, 1.0, 5.0);
}`;

const fragmentShader = /* glsl */ `
varying float shine;
void main() {
  float soft = smoothstep(0.5, 0.1, distance(gl_PointCoord, vec2(0.5)));
  gl_FragColor = vec4(vec3(1.0, 0.93, 0.8), soft * shine * 0.5);
}`;

const between = ([low, high]) => low + Math.random() * (high - low);

const scatter = () => {
  const spots = new Float32Array(AMOUNT * 3);
  const seeds = new Float32Array(AMOUNT);
  for (let i = 0; i < AMOUNT; i += 1) {
    const y = between(WINDOW.y);
    const way = Math.random() * Math.min(1, (y - 0.42) / -SUN[1]);
    spots.set([WINDOW.x + SUN[0] * way, y + SUN[1] * way, between(WINDOW.z) + SUN[2] * way], i * 3);
    seeds[i] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(spots, 3));
  geometry.setAttribute("seed", new BufferAttribute(seeds, 1));
  return geometry;
};

/** Dust that only shows where the morning sun comes through the window. */
const SunDust = () => {
  const geometry = useMemo(scatter, []);
  const height = useThree(({ size, viewport }) => size.height * viewport.dpr);
  const uniforms = useRef({ time: { value: 0 }, pixels: { value: 900 } }).current;
  useFrame(() => {
    uniforms.time.value = performance.now() / 1000;
    uniforms.pixels.value = height;
  });
  return (
    <points geometry={geometry} raycast={() => null}>
      <shaderMaterial args={[{ uniforms, vertexShader, fragmentShader }]} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
  );
};

export default SunDust;
