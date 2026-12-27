import { CustomToneMapping, ShaderChunk } from "three";

// AgX keeps bright windows from burning out but looks flat on its own. This adds the contrast
// and saturation a photo of the room would have, in the same place AgX's own "looks" are applied.
const CONTRAST = "1.42";
const SATURATION = "1.12";

ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  ShaderChunk.tonemapping_pars_fragment
    .match(/vec3 AgXToneMapping\( vec3 color \) \{[^]*?\n\}/)[0]
    .replace("AgXToneMapping", "CustomToneMapping")
    .replace(
      "color = agxDefaultContrastApprox( color );",
      /* glsl */ `color = agxDefaultContrastApprox( color );
	color = pow( max( color, 0.0 ), vec3( ${CONTRAST} ) );
	color = mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), color, ${SATURATION} );`,
    ),
);

export const RoomToneMapping = CustomToneMapping;
