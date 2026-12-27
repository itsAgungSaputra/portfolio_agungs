import { ShaderChunk, Vector3 } from "three";

// Mirrors LIGHT_RANGE in tools/room/build.py: how bright a fully white texel is.
export const LIGHT_RANGE = { day: 8, night: 3 };

// Mirrors the room's size and the spot the reflections were captured from.
const ROOM_MIN = new Vector3(-1.55, 0, -1.75);
const ROOM_MAX = new Vector3(1.55, 2.8, 1.75);
const CAPTURE_POINT = new Vector3(0, 1.3, 0);
// Where most light comes from: the window by day, the bulb at night.
const WINDOW_SPOT = new Vector3(-1.6, 1.45, 0.4);
const BULB_SPOT = new Vector3(0, 2.65, 0.1);

const VERTEX_HEADER = /* glsl */ `
uniform float sway;
uniform float swayTime;
varying vec3 vRoomPosition;
#include <common>`;

// Cloth that hangs from a rail moves more the further down it is. Only the curtain has any `sway`.
const VERTEX_BODY = /* glsl */ `
#include <project_vertex>
vRoomPosition = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
if ( sway > 0.0 ) {
  float drop = clamp( ( 2.12 - vRoomPosition.y ) / 1.7, 0.0, 1.0 );
  float gust = 0.6 + 0.4 * sin( swayTime * 0.37 );
  float wave = sin( swayTime * 1.15 + vRoomPosition.z * 7.0 - drop * 1.6 ) + 0.45 * sin( swayTime * 2.3 + vRoomPosition.z * 15.0 );
  mvPosition += viewMatrix * vec4( sway * gust * drop * drop * wave, 0.0, sway * 0.4 * drop * wave, 0.0 );
  gl_Position = projectionMatrix * mvPosition;
}`;

// A plain environment map mirrors things as if they were infinitely far away. Tracing the
// reflected ray to the walls first puts the window's reflection where the floor would show it.
const FRAGMENT_HEADER = /* glsl */ `
uniform sampler2D nightLightMap;
uniform float nightAmount;
uniform float glow;
uniform vec3 roomMin;
uniform vec3 roomMax;
uniform vec3 capturePoint;
uniform vec3 windowSpot;
uniform vec3 bulbSpot;
varying vec3 vRoomPosition;
#include <common>`;

const ROOM_REFLECTION = /* glsl */ `
#include <envmap_physical_pars_fragment>
#ifdef ENVMAP_TYPE_CUBE_UV
vec3 getRoomReflection( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
  vec3 ray = reflect( - viewDir, normal );
  ray = normalize( mix( ray, normal, roughness * roughness ) );
  ray = inverseTransformDirection( ray, viewMatrix );
  vec3 toWalls = max( ( roomMax - vRoomPosition ) / ray, ( roomMin - vRoomPosition ) / ray );
  float reach = max( min( min( toWalls.x, toWalls.y ), toWalls.z ), 0.0 );
  vec3 seen = vRoomPosition + ray * reach - capturePoint;
  return textureCubeUV( envMap, seen, roughness ).rgb * envMapIntensity;
}
#endif`;

// The bake already holds every light, so the realtime light loops are compiled out.
const lightsWithoutLoops = ShaderChunk.lights_fragment_begin.replace(
  /NUM_(DIR|POINT|SPOT|RECT_AREA|HEMI)_LIGHTS/g,
  "0",
);

// Reflections fade where the bake is dark; otherwise shiny things glow in shadow.
const BAKED_LIGHT = /* glsl */ `
vec3 bakedLight = mix(
  texture2D( lightMap, vLightMapUv ).rgb * ${LIGHT_RANGE.day.toFixed(1)},
  texture2D( nightLightMap, vLightMapUv ).rgb * ${LIGHT_RANGE.night.toFixed(1)},
  nightAmount
);
#ifdef USE_NORMALMAP_TANGENTSPACE
  // A baked map knows how much light arrives but not from where, so threads and grain would stay flat.
  // Lighting them again from the brightest direction, relative to a smooth surface, brings them back.
  vec3 smoothNormal = inverseTransformDirection( nonPerturbedNormal, viewMatrix );
  vec3 reliefNormal = inverseTransformDirection( normal, viewMatrix );
  vec3 toLight = normalize( mix( windowSpot, bulbSpot, nightAmount ) - vRoomPosition );
  toLight = normalize( toLight - smoothNormal * min( dot( toLight, smoothNormal ), 0.0 ) + smoothNormal * 0.3 );
  bakedLight *= clamp( dot( reliefNormal, toLight ) / max( dot( smoothNormal, toLight ), 0.2 ), 0.25, 1.9 );
#endif
irradiance += bakedLight * PI;
#if defined( ENVMAP_TYPE_CUBE_UV ) && defined( RE_IndirectSpecular )
  float shade = clamp( dot( bakedLight, vec3( 0.333 ) ) * mix( 3.0, 9.0, nightAmount ), 0.0, 1.0 );
  radiance += shade * getRoomReflection( geometryViewDir, geometryNormal, material.roughness );
#endif`;

const GLOW = /* glsl */ `
#include <emissivemap_fragment>
totalEmissiveRadiance += vec3( 1.0, 0.68, 0.36 ) * glow * nightAmount;`;

/**
 * Lights a material from two baked maps. `nightAmount` is a uniform shared by the whole room,
 * going from day (0) to night (1); `glow` is how strongly the material itself shines at night. `sway` is how far,
 * in metres, its lower edge moves in the breeze.
 */
export const applyBakedLight = (material, { day, night, nightAmount, glow = 0, sway = 0, swayTime }) => {
  material.lightMap = day;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      nightLightMap: { value: night },
      nightAmount,
      glow: { value: glow },
      roomMin: { value: ROOM_MIN },
      roomMax: { value: ROOM_MAX },
      capturePoint: { value: CAPTURE_POINT },
      windowSpot: { value: WINDOW_SPOT },
      bulbSpot: { value: BULB_SPOT },
      sway: { value: sway },
      swayTime,
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", VERTEX_HEADER)
      .replace("#include <project_vertex>", VERTEX_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", FRAGMENT_HEADER)
      .replace("#include <envmap_physical_pars_fragment>", ROOM_REFLECTION)
      .replace("#include <emissivemap_fragment>", GLOW)
      .replace("#include <lights_fragment_begin>", lightsWithoutLoops)
      .replace("#include <lights_fragment_maps>", BAKED_LIGHT);
  };
  material.customProgramCacheKey = () => "baked-light";
};
