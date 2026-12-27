import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { getMeshes } from "./useBakedRoom";

const HIGHLIGHT_STRENGTH = 0.22;

const BakedPart = ({ part, isActive = false }) => {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    getMeshes(part).forEach(({ material }) => {
      material.emissiveIntensity = isActive ? HIGHLIGHT_STRENGTH : 0;
    });
    invalidate();
  }, [part, isActive, invalidate]);
  return <primitive object={part} />;
};

export default BakedPart;
