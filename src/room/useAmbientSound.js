import { useCallback, useEffect, useRef, useState } from "react";

const TRACKS = { day: "/room/morning.mp3", night: "/room/night.mp3" };
const VOLUME = 0.16;
const FADE_SECONDS = 1.2;
// MP3 pads both ends with a little silence; looping inside it keeps the seam inaudible.
const LOOP_MARGIN = 0.06;

const createPlayer = () => {
  const context = new AudioContext();
  const tracks = {};

  const load = (name) => {
    tracks[name] ??= fetch(TRACKS[name])
      .then((response) => response.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => {
        if (context.state === "closed") return null;
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = LOOP_MARGIN;
        source.loopEnd = buffer.duration - LOOP_MARGIN;
        gain.gain.value = 0;
        source.connect(gain).connect(context.destination);
        source.start(0, LOOP_MARGIN);
        return gain.gain;
      });
    return tracks[name];
  };

  const fade = (level, volume) => level.setTargetAtTime(volume, context.currentTime, FADE_SECONDS / 3);

  return {
    context,
    play: async (name) => {
      const level = await load(name);
      if (!level) return;
      Object.entries(tracks).forEach(([other, track]) => {
        if (other !== name) track.then((otherLevel) => otherLevel && fade(otherLevel, 0));
      });
      fade(level, VOLUME);
    },
    stop: () => Object.values(tracks).forEach((track) => track.then((level) => level && fade(level, 0))),
  };
};

/** The street outside: birds by day, crickets by night. Starts only after the visitor has interacted. */
export const useAmbientSound = ({ isAwake, isDark }) => {
  const [isMuted, setIsMuted] = useState(() => localStorage.getItem("sound") === "off");
  const playerRef = useRef(null);

  useEffect(() => {
    if (!isAwake) return undefined;
    if (isMuted) {
      playerRef.current?.stop();
      return undefined;
    }

    const start = () => {
      playerRef.current ??= createPlayer();
      const { context, play } = playerRef.current;
      context.resume();
      // Sound is a bonus: if it cannot load, the room simply stays quiet.
      play(isDark ? "night" : "day").catch((error) => {
        if (context.state !== "closed") console.warn("No ambient sound:", error);
      });
    };
    if (navigator.userActivation?.hasBeenActive ?? true) {
      start();
      return undefined;
    }
    // Opened through a direct link: browsers only allow sound after the first tap or key.
    const events = ["pointerdown", "keydown"];
    const handleFirst = () => {
      events.forEach((name) => window.removeEventListener(name, handleFirst));
      start();
    };
    events.forEach((name) => window.addEventListener(name, handleFirst));
    return () => events.forEach((name) => window.removeEventListener(name, handleFirst));
  }, [isAwake, isDark, isMuted]);

  useEffect(() => {
    const handleVisibility = () => {
      const context = playerRef.current?.context;
      if (document.hidden) context?.suspend();
      else context?.resume();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      playerRef.current?.context.close();
      playerRef.current = null;
    };
  }, []);

  const toggleSound = useCallback(() => {
    setIsMuted((current) => {
      localStorage.setItem("sound", current ? "on" : "off");
      return !current;
    });
  }, []);

  return { isMuted, toggleSound };
};
