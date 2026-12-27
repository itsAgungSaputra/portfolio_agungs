import { useCallback, useEffect, useState } from "react";
import { roomObjects, stops } from "./stops";

const parseHash = () => {
  const [head, tail] = window.location.hash.replace(/^#/, "").split("/");
  if (roomObjects[head]) return { objectId: head, itemId: tail ?? null };
  return { stopId: head === "room" && stops[tail] ? tail : "bed", objectId: null, itemId: null };
};

/**
 * While something is open, its history entry remembers where the visitor stood (`from`) and how many
 * entries ago that was (`depth`). Closing goes back that far, so the Back button never reopens it.
 * A link straight to an object gets the entry it would have had if the visitor had walked there.
 */
const readRoute = () => {
  const route = parseHash();
  if (!route.objectId) return route;
  if (!window.history.state?.depth) {
    const { hash } = window.location;
    const from = roomObjects[route.objectId].stop;
    window.history.replaceState(null, "", `#room/${from}`);
    window.history.pushState({ from, depth: 1 }, "", hash);
  }
  return { ...route, stopId: window.history.state.from };
};

export const useRoomRoute = () => {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const handleRouteChange = () => setRoute(readRoute());
    window.addEventListener("popstate", handleRouteChange);
    return () => window.removeEventListener("popstate", handleRouteChange);
  }, []);

  const goToStop = useCallback((stopId) => {
    window.history.pushState(null, "", `#room/${stopId}`);
    setRoute(readRoute());
  }, []);

  const openObject = useCallback((objectId, itemId) => {
    const depth = (window.history.state?.depth ?? 0) + 1;
    window.history.pushState({ from: readRoute().stopId, depth }, "", `#${itemId ? `${objectId}/${itemId}` : objectId}`);
    setRoute(readRoute());
  }, []);

  const closeObject = useCallback(() => window.history.go(-window.history.state.depth), []);

  return { ...route, goToStop, openObject, closeObject };
};
