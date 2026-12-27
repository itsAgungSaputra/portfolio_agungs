import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);

export { gsap, ScrollTrigger };

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis = null;

/** Everything that moves runs on GSAP's ticker, so scroll and animation never disagree by a frame. */
export const startSmoothScroll = () => {
  lenis = new Lenis({ lerp: 0.11 });
  const tick = (seconds) => lenis?.raf(seconds * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = null;
  };
};

export const holdScroll = (isHeld) => (isHeld ? lenis?.stop() : lenis?.start());

/** `target` is an element or a distance from the top in pixels. */
export const scrollToTarget = (target, { isInstant = false } = {}) => {
  if (lenis) {
    lenis.scrollTo(target, { immediate: isInstant, duration: 1.2, easing: (t) => 1 - (1 - t) ** 4, force: true });
  } else if (typeof target === "number") {
    window.scrollTo(0, target);
  } else {
    target.scrollIntoView();
  }
};
