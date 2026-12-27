import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import VersionLink from "../components/VersionLink";
import { projectImages } from "../content/projects";
import { useLanguage } from "../context/LanguageContext";
import { useReducedMotion } from "../hooks/useMediaQuery";
import { useTheme } from "../hooks/useTheme";
import ContactPanel from "../panels/ContactPanel";
import CvPanel from "../panels/CvPanel";
import EducationPanel from "../panels/EducationPanel";
import ExperiencePanel from "../panels/ExperiencePanel";
import GuitarPanel from "../panels/GuitarPanel";
import MusicPanel from "../panels/MusicPanel";
import PanelShell from "../panels/PanelShell";
import ProjectsPanel from "../panels/ProjectsPanel";
import SkillsPanel from "../panels/SkillsPanel";
import CameraRig from "./CameraRig";
import FloorMarker from "./FloorMarker";
import ObjectLabels from "./ObjectLabels";
import RoomMenu from "./RoomMenu";
import RoomScene from "./RoomScene";
import WakeUp from "./WakeUp";
import { RoomToneMapping } from "./toneMapping";
import { LYING_POSE, objectIds, roomObjects, stops } from "./stops";
import { useAmbientSound } from "./useAmbientSound";
import { useRoomRoute } from "./useRoomRoute";

const DEFAULT_PROJECT = "thu";
const PROJECT_IDS = Object.keys(projectImages);
const SLIDE_SECONDS = 6;
const NO_INSET = { x: 0, y: 0 };

const panels = {
  portfolio: ProjectsPanel,
  cv: CvPanel,
  experience: ExperiencePanel,
  skills: SkillsPanel,
  education: EducationPanel,
  contact: ContactPanel,
  guitar: GuitarPanel,
  music: MusicPanel,
};

// Mirrors the .panel rules in index.css: a side column on wide screens, a bottom sheet on narrow ones.
const measurePanelInset = () =>
  window.innerWidth >= 900
    ? { x: Math.min(560, window.innerWidth * 0.44), y: 0 }
    : { x: 0, y: window.innerHeight * 0.62 };

const usePanelInset = () => {
  const [inset, setInset] = useState(measurePanelInset);
  useEffect(() => {
    const handleResize = () => setInset(measurePanelInset());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return inset;
};

/** Mounts only once everything the room suspends on has loaded. */
const ReadySignal = ({ onReady }) => {
  useEffect(onReady, [onReady]);
  return null;
};

const RoomExperience = ({ onContextLost }) => {
  const { t, toggleLanguage } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const { stopId, objectId, itemId, goToStop, openObject, closeObject } = useRoomRoute();
  const [isAwake, setIsAwake] = useState(() => window.location.hash.length > 1);
  const [isReady, setIsReady] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [previewId, setPreviewId] = useState(DEFAULT_PROJECT);
  const openPanelInset = usePanelInset();
  const { isMuted, toggleSound } = useAmbientSound({ isAwake, isDark });
  const [needsHint, setNeedsHint] = useState(true);

  const stop = stops[stopId];
  const pose = useMemo(() => {
    if (!isAwake) return LYING_POSE;
    return objectId ? roomObjects[objectId].close : stop;
  }, [isAwake, objectId, stop]);

  const handleHover = useCallback((id, isHovering) => {
    setHoveredId((current) => {
      if (isHovering) return id;
      return current === id ? null : current;
    });
  }, []);

  // The click that opens something reaches the stage too, by which time it is already open.
  const pressedWhileOpen = useRef(false);

  const markReady = useCallback(() => setIsReady(true), []);

  const startedAsleep = useRef(!isAwake);
  useEffect(() => {
    // Waits for the commit, because the controls are inert until the visitor is awake.
    if (isAwake && startedAsleep.current) {
      document.getElementById("room-menu-button")?.focus({ preventScroll: true });
    }
  }, [isAwake]);

  // The laptop leafs through the projects while nobody is using it.
  const isLaptopIdle = isAwake && objectId !== "portfolio" && !prefersReducedMotion;
  useEffect(() => {
    if (!isLaptopIdle) return undefined;
    const showNext = () => setPreviewId((current) => PROJECT_IDS[(PROJECT_IDS.indexOf(current) + 1) % PROJECT_IDS.length]);
    const slides = setInterval(showNext, SLIDE_SECONDS * 1000);
    return () => clearInterval(slides);
  }, [isLaptopIdle]);

  // The hint has done its job once the visitor has gone anywhere.
  useEffect(() => {
    if (isAwake && (objectId || stopId !== "bed")) setNeedsHint(false);
  }, [isAwake, objectId, stopId]);

  // Named things come first: where labels collide, the name wins over the dot.
  const labels = objectIds
    .map((id) => {
      const { label, isSmall, stop: homeStop } = roomObjects[id];
      const isNamed = (stopId === "bed" && !isSmall) || homeStop === stopId || hoveredId === id;
      return { id, position: label, name: isNamed ? t(`room.objects.${id}.title`) : null };
    })
    .sort((a, b) => Boolean(b.name) - Boolean(a.name));

  const Panel = isAwake && objectId ? panels[objectId] : null;
  const isExploring = isAwake && !objectId;
  const shownProject = projectImages[itemId] ? itemId : previewId;

  return (
    <main className="room">
      <div
        className="room-stage"
        data-hovering={Boolean(hoveredId)}
        aria-hidden="true"
        onPointerDown={() => {
          pressedWhileOpen.current = Boolean(objectId);
        }}
        onClick={() => pressedWhileOpen.current && objectId && closeObject()}
      >
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          gl={{ toneMapping: RoomToneMapping }}
          camera={{ near: 0.05, far: 20 }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", onContextLost, { once: true });
          }}
        >
          <CameraRig
            pose={pose}
            yawLimit={stop.yawLimit}
            panelInset={Panel ? openPanelInset : NO_INSET}
            canLook={isExploring}
            isInstant={Boolean(prefersReducedMotion)}
          />
          <Suspense fallback={null}>
          <RoomScene
            isDark={isDark}
            isMoving={isAwake && !prefersReducedMotion}
            hoveredId={isExploring ? hoveredId : null}
            projectId={shownProject}
            onSelect={(id) => isExploring && openObject(id)}
            onHover={handleHover}
          />
          <ReadySignal onReady={markReady} />
          </Suspense>
          {isExploring && <ObjectLabels labels={labels} onSelect={openObject} onHoverChange={handleHover} />}
          {isExploring &&
            Object.entries(stops)
              .filter(([id, { marker }]) => marker && id !== stopId)
              .map(([id, { marker }]) => (
                <FloorMarker
                  key={id}
                  marker={marker}
                  onSelect={() => goToStop(id)}
                  isHovered={hoveredId === `stop-${id}`}
                  onHoverChange={(isHovering) => handleHover(`stop-${id}`, isHovering)}
                />
              ))}
        </Canvas>
      </div>

      {isAwake && !isReady && (
        <p role="status" className="room-loading">
          {t("room.loading")}
        </p>
      )}

      {prefersReducedMotion && <div key={`${stopId}-${objectId}`} className="room-cut" />}

      <div className="hud" inert={isExploring ? undefined : ""} data-visible={isExploring}>
        <div className="hud-bar">
          <RoomMenu onSelect={openObject} onHover={handleHover} />
          {stopId !== "bed" && (
            <button type="button" onClick={() => goToStop("bed")} className="hud-button">
              {t("room.backTo.bed")}
            </button>
          )}
          {needsHint && <p className="hud-hint">{t("room.lookHint")}</p>}
          <div className="contents sm:ml-auto sm:flex sm:flex-wrap sm:justify-end sm:gap-2">
            <button type="button" onClick={toggleLanguage} className="hud-button">
              {t("room.switchLanguage")}
            </button>
            <button type="button" onClick={toggleSound} className="hud-button">
              {isMuted ? t("room.soundOn") : t("room.soundOff")}
            </button>
            <button type="button" onClick={toggleTheme} className="hud-button">
              {isDark ? t("room.lightOff") : t("room.lightOn")}
            </button>
            <VersionLink view="web" className="hud-button">
              {t("room.webVersion")}
            </VersionLink>
          </div>
        </div>
      </div>

      {Panel && (
        <PanelShell key={objectId} title={t(`room.objects.${objectId}.title`)} stopId={stopId} onClose={closeObject}>
          <Panel
            itemId={itemId}
            onOpenItem={(id) => openObject(objectId, id)}
            onBackToList={() => openObject(objectId)}
            onPreview={setPreviewId}
          />
        </PanelShell>
      )}

      <WakeUp isAwake={isAwake} isReady={isReady} onWake={() => setIsAwake(true)} />
    </main>
  );
};

export default RoomExperience;
