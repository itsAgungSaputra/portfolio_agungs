import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

const FRAMES_PER_SECOND = 30;

/** The room only draws when asked. While something in it moves by itself, this asks thirty times a second. */
const Heartbeat = () => {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const beat = setInterval(() => !document.hidden && invalidate(), 1000 / FRAMES_PER_SECOND);
    return () => clearInterval(beat);
  }, [invalidate]);
  return null;
};

export default Heartbeat;
