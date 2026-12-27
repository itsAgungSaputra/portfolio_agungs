import { Suspense } from "react";
import { useTexture } from "@react-three/drei";
import { SRGBColorSpace } from "three";
import { projectImages } from "../content/projects";
import BakedPart from "./BakedPart";
import Heartbeat from "./ambient/Heartbeat";
import SunDust from "./ambient/SunDust";
import { FanBlades, SecondHand } from "./ambient/Turning";
import WindowGlare from "./WindowGlare";
import { objectIds } from "./stops";
import { useBakedRoom } from "./useBakedRoom";

const SCENERY = ["shell", "static", "curtain", "furniture"];

const markAsColor = (texture) => {
  texture.colorSpace = SRGBColorSpace;
};

const Interactive = ({ onSelect, onHoverChange, children }) => (
  <group
    onClick={(event) => {
      event.stopPropagation();
      if (event.delta < 6) onSelect();
    }}
    onPointerOver={(event) => {
      event.stopPropagation();
      onHoverChange(true);
    }}
    onPointerOut={() => onHoverChange(false)}
  >
    {children}
  </group>
);

// Mirrors LAPTOP and LID_LEAN in tools/room/furnish.py, a hair in front of the display.
const LAPTOP_SCREEN = { position: [-1.08, 0.8676, -1.5872], rotation: [-Math.PI / 9, 0, 0], size: [0.345, 0.194] };

const LaptopScreen = ({ projectId, isDark }) => {
  const texture = useTexture(projectImages[projectId], markAsColor);
  const [width, height] = LAPTOP_SCREEN.size;
  // Wide screenshots leave black bars, the way a real display would.
  const shownHeight = Math.min(height, (width * texture.image.height) / texture.image.width);
  return (
    <mesh position={LAPTOP_SCREEN.position} rotation={LAPTOP_SCREEN.rotation} scale-y={shownHeight}>
      <planeGeometry args={[width, 1]} />
      <meshBasicMaterial map={texture} toneMapped={false} color={isDark ? "#D8D8D8" : "#F4F4F4"} />
    </mesh>
  );
};

/** The neighbour's wall and roof, seen past the open shutter. */
const Outside = ({ isDark }) => {
  const texture = useTexture("/room/outside.webp", markAsColor);
  return (
    <mesh position={[-4.55, 1.68, 0.4]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[5, 3.75]} />
      <meshBasicMaterial map={texture} toneMapped={false} color={isDark ? "#141E30" : "#FFFFFF"} />
    </mesh>
  );
};

const RoomScene = ({ isDark, isMoving, hoveredId, projectId, onSelect, onHover }) => {
  const room = useBakedRoom(isDark, isMoving);

  return (
    <>
      {/* Only shows below the picture of the street, when looking steeply down through the window */}
      <color attach="background" args={[isDark ? "#0B111C" : "#CFCDC6"]} />
      <Outside isDark={isDark} />
      {!isDark && <WindowGlare />}
      {isMoving && <Heartbeat />}
      {isMoving && !isDark && <SunDust />}
      <FanBlades part={room.blades} isMoving={isMoving} />
      <SecondHand part={room["second-hand"]} isMoving={isMoving} />
      {SCENERY.map((name) => (
        <BakedPart key={name} part={room[name]} />
      ))}
      {objectIds.map((id) => (
        <Interactive key={id} onSelect={() => onSelect(id)} onHoverChange={(isHovering) => onHover(id, isHovering)}>
          <BakedPart part={room[id]} isActive={hoveredId === id} />
          {id === "portfolio" && (
            <Suspense fallback={null}>
              <LaptopScreen projectId={projectId} isDark={isDark} />
            </Suspense>
          )}
        </Interactive>
      ))}
    </>
  );
};

export default RoomScene;
