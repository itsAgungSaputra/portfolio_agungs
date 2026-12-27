import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";

const VERTICAL_FOV = 58;
const MIN_HORIZONTAL_FOV = 52;
const MAX_VERTICAL_FOV = 84;
const PITCH_LIMIT = MathUtils.degToRad(55);
const LOOK_DAMPING = 14;
const KEY_TURN = MathUtils.degToRad(18);
const FULL_TURN = Math.PI * 2;

const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const shortestTurn = (from, to) => MathUtils.euclideanModulo(to - from + Math.PI, FULL_TURN) - Math.PI;

const toAngles = ({ position, lookAt }) => {
  const direction = new Vector3(...lookAt).sub(new Vector3(...position)).normalize();
  return { yaw: Math.atan2(-direction.x, -direction.z), pitch: Math.asin(direction.y) };
};

/** Moves the camera between fixed poses and lets the visitor look around from each one. */
const CameraRig = ({ pose, yawLimit, panelInset, canLook, isInstant }) => {
  const { camera, gl, size, invalidate } = useThree();
  const start = useMemo(() => ({ position: new Vector3(...pose.position), ...toAngles(pose) }),
    // The rig only needs the first pose to know where it wakes up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []);
  const base = useRef({ position: start.position.clone(), yaw: start.yaw, pitch: start.pitch });
  const travel = useRef(null);
  const look = useRef({ yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 });
  const inset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const aspect = size.width / size.height;
    const fitted = 2 * Math.atan(Math.tan(MathUtils.degToRad(MIN_HORIZONTAL_FOV) / 2) / aspect);
    camera.fov = MathUtils.clamp(MathUtils.radToDeg(fitted), VERTICAL_FOV, MAX_VERTICAL_FOV);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);

  useEffect(() => {
    const from = base.current;
    const position = new Vector3(...pose.position);
    const angles = toAngles(pose);
    const fromYaw = from.yaw + look.current.yaw;
    const distance = from.position.distanceTo(position);
    travel.current = {
      progress: isInstant ? 1 : 0,
      duration: MathUtils.clamp(0.55 + distance * 0.3, 0.6, 1.3),
      fromPosition: from.position.clone(),
      fromYaw,
      fromPitch: from.pitch + look.current.pitch,
      toPosition: position,
      yawDelta: shortestTurn(fromYaw, angles.yaw),
      toPitch: angles.pitch,
      fromInset: { ...inset.current },
    };
    look.current = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
    invalidate();
  }, [pose, panelInset, isInstant, invalidate]);

  useEffect(() => {
    if (!canLook) return undefined;
    const element = gl.domElement;
    const limit = MathUtils.degToRad(yawLimit);
    let last = null;

    const turn = (yaw, pitch) => {
      const current = look.current;
      current.targetYaw = MathUtils.clamp(current.targetYaw + yaw, -limit, limit);
      current.targetPitch = MathUtils.clamp(
        current.targetPitch + pitch,
        -PITCH_LIMIT - base.current.pitch,
        PITCH_LIMIT - base.current.pitch,
      );
      invalidate();
    };
    const handleDown = (event) => {
      if (!event.isPrimary) return;
      last = { x: event.clientX, y: event.clientY };
    };
    const handleMove = (event) => {
      if (!last || !event.isPrimary) return;
      const radiansPerPixel = MathUtils.degToRad(camera.fov) / size.height;
      turn((event.clientX - last.x) * radiansPerPixel, (event.clientY - last.y) * radiansPerPixel);
      last = { x: event.clientX, y: event.clientY };
    };
    const handleUp = () => {
      last = null;
    };
    const handleKey = (event) => {
      if (event.target.closest?.("input, textarea, [role=dialog]")) return;
      const turns = {
        ArrowLeft: [KEY_TURN, 0],
        ArrowRight: [-KEY_TURN, 0],
        ArrowUp: [0, KEY_TURN / 2],
        ArrowDown: [0, -KEY_TURN / 2],
      }[event.key];
      if (!turns) return;
      event.preventDefault();
      turn(...turns);
    };

    element.addEventListener("pointerdown", handleDown);
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    window.addEventListener("keydown", handleKey);
    return () => {
      element.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
      window.removeEventListener("keydown", handleKey);
    };
  }, [canLook, yawLimit, camera, gl, size, invalidate]);

  useFrame((_, delta) => {
    // On-demand rendering can report a long gap after idling; cap it so motion never jumps.
    const step = Math.min(delta, 1 / 20);
    const trip = travel.current;

    if (trip) {
      trip.progress = Math.min(1, trip.progress + step / trip.duration);
      const eased = easeInOut(trip.progress);
      base.current.position.lerpVectors(trip.fromPosition, trip.toPosition, eased);
      base.current.yaw = trip.fromYaw + trip.yawDelta * eased;
      base.current.pitch = MathUtils.lerp(trip.fromPitch, trip.toPitch, eased);
      inset.current.x = MathUtils.lerp(trip.fromInset.x, panelInset.x, eased);
      inset.current.y = MathUtils.lerp(trip.fromInset.y, panelInset.y, eased);
      if (trip.progress === 1) travel.current = null;
      invalidate();
    }

    const current = look.current;
    current.yaw = MathUtils.damp(current.yaw, current.targetYaw, LOOK_DAMPING, step);
    current.pitch = MathUtils.damp(current.pitch, current.targetPitch, LOOK_DAMPING, step);
    if (Math.abs(current.yaw - current.targetYaw) + Math.abs(current.pitch - current.targetPitch) > 0.0005) {
      invalidate();
    }

    camera.position.copy(base.current.position);
    camera.rotation.set(base.current.pitch + current.pitch, base.current.yaw + current.yaw, 0, "YXZ");
    // Shifts the picture so the object stays centred in the area the panel leaves free.
    camera.setViewOffset(size.width, size.height, inset.current.x / 2, inset.current.y / 2, size.width, size.height);
  });

  return null;
};

export default CameraRig;
