import { useMemo } from "react";
import { AdditiveBlending, CanvasTexture } from "three";

const SIZE = 256;

/** Lenses bloom around a window that is far brighter than the room; this is that halo, by day only. */
const WindowGlare = () => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
    [[0, 0.5], [0.3, 0.3], [0.6, 0.09], [1, 0]].forEach(([stop, strength]) => {
      gradient.addColorStop(stop, `rgba(255, 246, 228, ${strength})`);
    });
    context.fillStyle = gradient;
    context.fillRect(0, 0, SIZE, SIZE);
    return new CanvasTexture(canvas);
  }, []);

  return (
    <sprite position={[-1.5, 1.45, 0.36]} scale={[2.3, 2.7, 1]} raycast={() => null}>
      <spriteMaterial map={texture} blending={AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} opacity={0.34} />
    </sprite>
  );
};

export default WindowGlare;
