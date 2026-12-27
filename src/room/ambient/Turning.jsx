import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import BakedPart from "../BakedPart";

// Mirrors build_fan() and the clock in tools/room/furnish.py.
const FAN_TURN = 0.12;
const FAN_PIVOT = new Vector3(0, 0.125, 0.064).applyAxisAngle(new Vector3(0, 1, 0), FAN_TURN).add(new Vector3(0.03, 0.44, -1.5));
const CLOCK_PIVOT = new Vector3(-0.2, 2.2, -1.749);
const FAN_SPEED = 13;

/** Turns a part around a point on the wall or the table; the part itself keeps its place in the room. */
const Turning = ({ part, pivot, turn = 0, getAngle }) => {
  const spinner = useRef(null);
  useFrame(() => {
    spinner.current.rotation.z = getAngle();
  });
  return (
    <group position={pivot} rotation-y={turn}>
      <group ref={spinner}>
        <group rotation-y={-turn}>
          <group position={pivot.clone().negate()}>
            <BakedPart part={part} />
          </group>
        </group>
      </group>
    </group>
  );
};

const seconds = () => performance.now() / 1000;

export const FanBlades = ({ part, isMoving }) => (
  <Turning part={part} pivot={FAN_PIVOT} turn={FAN_TURN} getAngle={() => (isMoving ? -seconds() * FAN_SPEED : 0)} />
);

/** Ticks once a second, at the visitor's own second. */
export const SecondHand = ({ part, isMoving }) => (
  <Turning part={part} pivot={CLOCK_PIVOT} getAngle={() => (isMoving ? -(new Date().getSeconds() / 60) * Math.PI * 2 : 0)} />
);
