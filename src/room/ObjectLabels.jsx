import { useMemo, useRef } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";

const EDGE = 6;
const GAP = 4;

const overlaps = (a, b) =>
  a.left < b.right + GAP && b.left < a.right + GAP && a.top < b.bottom + GAP && b.top < a.bottom + GAP;

/**
 * Pointer-only names and dots over the objects. Keyboard and screen reader users reach the same
 * objects through RoomMenu. A label that would be cut off or cover another one is hidden.
 */
const ObjectLabels = ({ labels, onSelect, onHoverChange }) => {
  const elements = useRef({});
  const spot = useMemo(() => new Vector3(), []);

  useFrame(({ camera, size }) => {
    const taken = [];
    labels.forEach(({ id, position }) => {
      const element = elements.current[id];
      if (!element) return;
      spot.set(...position).project(camera);
      const x = ((spot.x + 1) / 2) * size.width;
      const y = ((1 - spot.y) / 2) * size.height;
      const { offsetWidth: width, offsetHeight: height } = element.firstElementChild;
      const box = { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
      const isCut = box.left < EDGE || box.right > size.width - EDGE || box.top < EDGE;
      const isShown = spot.z < 1 && !isCut && !taken.some((other) => overlaps(box, other));
      if (isShown) taken.push(box);
      element.style.visibility = isShown ? "visible" : "hidden";
    });
  });

  return labels.map(({ id, position, name }) => (
    <Html key={id} position={position} center zIndexRange={[20, 0]}>
      <button
        ref={(element) => {
          elements.current[id] = element;
        }}
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="hotspot"
        onClick={() => onSelect(id)}
        onPointerEnter={() => onHoverChange(id, true)}
        onPointerLeave={() => onHoverChange(id, false)}
      >
        <span className={name ? "hotspot-name" : "hotspot-dot"}>{name}</span>
      </button>
    </Html>
  ));
};

export default ObjectLabels;
