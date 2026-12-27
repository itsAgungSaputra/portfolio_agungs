import { useCallback, useSyncExternalStore } from "react";

export const useMediaQuery = (query) => {
  const subscribe = useCallback((listener) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
};

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
