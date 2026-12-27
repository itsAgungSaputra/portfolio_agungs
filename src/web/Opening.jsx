import { useEffect, useRef, useState } from "react";
import { projectImages } from "../content/projects";
import { useLanguage } from "../context/LanguageContext";
import KineticLine from "./KineticLine";
import WorkStatus from "./WorkStatus";
import { gsap, prefersReducedMotion } from "./motion";

const SEEN_KEY = "web-intro-seen";
const SHORTEST_INTRO = 1.1;
const LONGEST_INTRO = 1.8;

// Farther pictures drift less with the pointer and leave more slowly when the page scrolls.
const FLOATING = [
  { id: "geolocation", depth: 0.35 },
  { id: "simikom", depth: 0.55 },
  { id: "thu", depth: 0.8 },
  { id: "ksl", depth: 1.15 },
];

const useIntro = (stageRef) => {
  const [isDone, setIsDone] = useState(() => prefersReducedMotion() || localStorage.getItem(SEEN_KEY) === "yes");
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (isDone) return undefined;
    const waits = [document.fonts.ready, ...[...stageRef.current.querySelectorAll("img")].map((image) => image.decode().catch(() => {}))];
    let loaded = 0;
    waits.forEach((wait) => wait.then(() => { loaded += 1; }));
    let shown = 0;
    let elapsed = 0;
    const tick = (_, milliseconds) => {
      elapsed += milliseconds / 1000;
      const real = elapsed > LONGEST_INTRO ? 1 : loaded / waits.length;
      shown = Math.min(real, elapsed / SHORTEST_INTRO, shown + milliseconds / 400);
      setCount(Math.round(shown * 100));
      if (shown < 1) return;
      gsap.ticker.remove(tick);
      localStorage.setItem(SEEN_KEY, "yes");
      setIsDone(true);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [isDone, stageRef]);

  return { isDone, count };
};

const Opening = ({ isFallback, onReady }) => {
  const { t } = useLanguage();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const nameRef = useRef(null);
  const { isDone, count } = useIntro(stageRef);

  useEffect(() => {
    if (isDone) onReady();
  }, [isDone, onReady]);

  // The name shrinks into the mark in the corner, which has exactly the same shape.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const context = gsap.context(() => {
      const mark = document.querySelector(".web-mark");
      const name = nameRef.current;
      const toMark = () => {
        const from = name.getBoundingClientRect();
        const to = mark.getBoundingClientRect();
        const now = { x: gsap.getProperty(name, "x"), y: gsap.getProperty(name, "y"), scale: gsap.getProperty(name, "scaleX") };
        return { x: to.left - (from.left - now.x), y: to.top - (from.top - now.y), scale: to.width / (from.width / now.scale) };
      };
      let landing = null;
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onRefreshInit: () => { landing = null; },
          onUpdate: ({ progress }) => document.documentElement.classList.toggle("name-landed", progress > 0.985),
        },
      });
      const landed = (key) => () => { landing ??= toMark(); return landing[key]; };
      timeline.to(name, { x: landed("x"), y: landed("y"), scale: landed("scale"), ease: "power2.inOut", duration: 1 }, 0);
      FLOATING.forEach(({ id, depth }) => {
        timeline.to(`[data-float="${id}"]`, { y: () => -window.innerHeight * (0.55 + depth * 0.75), ease: "none", duration: 1 }, 0);
      });
      timeline.to(".opening-foot", { autoAlpha: 0, duration: 0.25 }, 0);
    }, sectionRef);
    return () => {
      context.revert();
      document.documentElement.classList.remove("name-landed");
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia("(hover: hover)").matches) return undefined;
    const drifts = FLOATING.map(({ id, depth }) => {
      const picture = stageRef.current.querySelector(`[data-float="${id}"] > img`);
      const options = { duration: 0.9, ease: "power3.out" };
      return { depth, x: gsap.quickTo(picture, "x", options), y: gsap.quickTo(picture, "y", options) };
    });
    const handlePointer = ({ clientX, clientY }) => {
      drifts.forEach(({ depth, x, y }) => {
        x((clientX / window.innerWidth - 0.5) * -70 * depth);
        y((clientY / window.innerHeight - 0.5) * -46 * depth);
      });
    };
    const stage = stageRef.current;
    stage.addEventListener("pointermove", handlePointer);
    return () => stage.removeEventListener("pointermove", handlePointer);
  }, []);

  // While things load, the name builds up letter by letter.
  useEffect(() => {
    const letters = [...nameRef.current.querySelectorAll(".kinetic-letters > span")];
    letters.forEach((letter, index) => letter.classList.toggle("is-set", isDone || index < (count / 100) * letters.length));
  }, [count, isDone]);

  return (
    <section id="home" ref={sectionRef} className="opening">
      <div ref={stageRef} className={`opening-stage ${isDone ? "is-open" : ""}`}>
        {FLOATING.map(({ id }) => (
          <div key={id} data-float={id} className={`opening-picture is-${id}`} aria-hidden="true">
            <img src={projectImages[id]} alt="" />
          </div>
        ))}
        <h1 className="opening-title">
          <span className="sr-only">Agung Saputra</span>
          <span ref={nameRef} className="opening-name">
            <KineticLine text="AGUNG" calmsWhenSmall />
            <KineticLine text="SAPUTRA" calmsWhenSmall />
          </span>
        </h1>
        <div className="opening-foot">
          <p className="opening-role">{t("hero.role")}, {t("hero.locationValue")}</p>
          <WorkStatus />
          {isFallback && <p className="opening-note">{t("room.fallback")}</p>}
          {!isDone && <p className="opening-count" aria-hidden="true">{count}</p>}
        </div>
      </div>
    </section>
  );
};

export default Opening;
