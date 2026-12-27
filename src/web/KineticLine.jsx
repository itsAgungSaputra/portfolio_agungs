import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "./motion";

const NARROWEST = 75;
const NORMAL = 100;
const WIDEST = 125;
const PROBE_SIZE = 200;
const REACH = 0.3;

const clamp = (value) => Math.min(WIDEST, Math.max(NARROWEST, value));

/**
 * One line of type that keeps its length while its letters do not: those near the pointer grow wider and the
 * others give up the room, which the font can do because its width is a variable axis.
 * It fills its container, unless `keepsSize` leaves the size to the page. With `calmsWhenSmall` it comes to rest
 * as the page scales it down.
 */
const KineticLine = ({ text, isLive = true, keepsSize = false, calmsWhenSmall = false }) => {
  const lineRef = useRef(null);

  useEffect(() => {
    const line = lineRef.current;
    const letters = [...line.children];
    const pointer = { x: -9999, y: -9999, strength: 0 };
    let metrics = [];
    let widths = letters.map(() => NORMAL);
    let box = null;
    let isNear = false;
    let fittedWidth = 0;
    let isGone = false;

    const measureAt = (stretch) => {
      letters.forEach((letter) => { letter.style.fontStretch = `${stretch}%`; });
      return letters.map((letter) => letter.getBoundingClientRect().width / PROBE_SIZE);
    };

    const applyWidths = () => {
      letters.forEach((letter, index) => { letter.style.fontStretch = `${widths[index].toFixed(2)}%`; });
    };

    // The font is drawn at three widths and blends in a straight line between each two.
    const letterWidth = ({ narrow, normal, wide }, stretch) =>
      stretch < NORMAL
        ? narrow + ((normal - narrow) * (stretch - NARROWEST)) / (NORMAL - NARROWEST)
        : normal + ((wide - normal) * (stretch - NORMAL)) / (WIDEST - NORMAL);
    const lineWidth = () => metrics.reduce((sum, metric, index) => sum + letterWidth(metric, widths[index]), 0);
    const restWidth = () => metrics.reduce((sum, { normal }) => sum + normal, 0);

    const fit = () => {
      line.style.transform = "";
      line.style.fontSize = `${PROBE_SIZE}px`;
      const scale = line.getBoundingClientRect().width / line.offsetWidth || 1;
      const [narrow, normal, wide] = [NARROWEST, NORMAL, WIDEST].map(measureAt);
      metrics = letters.map((_, index) => ({
        narrow: narrow[index] / scale,
        normal: normal[index] / scale,
        wide: wide[index] / scale,
        growth: (wide[index] - narrow[index]) / scale,
      }));
      line.style.fontSize = keepsSize ? "" : `${line.offsetWidth / restWidth()}px`;
      applyWidths();
      box = null;
      fittedWidth = line.offsetWidth;
    };

    // Hidden until its own face is here, or the letters would jump when it arrives.
    line.style.visibility = "hidden";
    const show = () => {
      if (isGone) return;
      fit();
      line.style.visibility = "";
      resizeObserver.observe(line);
    };
    // Waiting for fonts.ready is not enough: it can settle before this face has been asked for.
    const prepare = () => document.fonts.load(`${getComputedStyle(line).fontWeight} ${PROBE_SIZE}px "Mona Sans Variable"`, text).then(show, show);
    const resizeObserver = new ResizeObserver(() => {
      if (!keepsSize && line.offsetWidth !== fittedWidth) fit();
    });
    // Measuring makes the browser lay out the page several times, so a line waits until it is almost on screen.
    const nearness = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !metrics.length) prepare();
      isNear = entry.isIntersecting;
    }, { rootMargin: "50% 0px" });
    nearness.observe(line);
    const stopWatching = () => {
      isGone = true;
      nearness.disconnect();
      resizeObserver.disconnect();
    };
    if (!isLive || prefersReducedMotion()) return stopWatching;

    const handlePointer = (event) => {
      box = line.getBoundingClientRect();
      pointer.x = (event.clientX - box.left) / box.width;
      pointer.y = (event.clientY - (box.top + box.height / 2)) / box.width;
      pointer.strength = 1;
    };
    window.addEventListener("pointermove", handlePointer, { passive: true });

    const tick = (seconds) => {
      if (!isNear || !metrics.length) return;
      const target = restWidth();
      const calm = calmsWhenSmall ? Math.max(0, 1 - (1 - line.getBoundingClientRect().width / line.offsetWidth) * 1.12) : 1;
      let position = 0;
      const totalGrowth = metrics.reduce((sum, { growth }) => sum + growth, 0);
      // A fallback font has no width axis to play with.
      if (totalGrowth <= 0) return;
      const pulls = metrics.map((metric, index) => {
        const width = letterWidth(metric, widths[index]);
        const center = (position + width / 2) / target;
        position += width;
        const distance = Math.hypot(center - pointer.x, pointer.y) / REACH;
        // A slow swell keeps the line alive while nobody touches it.
        return calm * (Math.exp(-distance * distance) + 0.16 * Math.sin(seconds * 0.9 + index * 0.95));
      });
      const average = metrics.reduce((sum, { growth }, index) => sum + growth * pulls[index], 0) / totalGrowth;
      widths = widths.map((width, index) => width + (clamp(NORMAL + (pulls[index] - average) * 58) - width) * 0.1);
      applyWidths();
      // Letters do not all grow at the same rate, and the whole line takes up the small difference.
      line.style.transform = `scaleX(${(target / lineWidth()).toFixed(4)})`;
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", handlePointer);
      stopWatching();
    };
  }, [text, isLive, keepsSize, calmsWhenSmall]);

  return (
    <span className={`kinetic-line ${keepsSize ? "is-inline" : ""}`} aria-hidden="true">
      <span ref={lineRef} className="kinetic-letters">
        {[...text].map((letter, index) => (
          <span key={`${letter}-${index}`}>{letter === " " ? "\u00a0" : letter}</span>
        ))}
      </span>
    </span>
  );
};

export default KineticLine;
