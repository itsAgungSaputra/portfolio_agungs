import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../hooks/useTheme";
import { gsap, prefersReducedMotion, scrollToTarget, ScrollTrigger } from "./motion";

const CLICK_SLOP = 6;

// Each project rests in front for a while before the wheel turns to the next one.
const settle = (progress) => {
  const index = Math.floor(progress);
  const rest = Math.min(1, Math.max(0, (progress - index - 0.24) / 0.52));
  return index + rest * rest * (3 - 2 * rest);
};

const readGround = () => {
  const [r, g, b] = getComputedStyle(document.querySelector(".web")).backgroundColor.match(/[\d.]+/g).map(Number);
  return [r / 255, g / 255, b / 255];
};

const canPlay = () => !prefersReducedMotion() && Boolean(document.createElement("canvas").getContext("webgl"));

const ProjectList = ({ projects, onOpen }) => {
  const { t } = useLanguage();
  return (
    <ul className="work-list">
      {projects.map((project) => (
        <li key={project.id}>
          <img src={project.image} alt="" loading="lazy" />
          <h3>{project.name}</h3>
          <p>{t(`web.summaries.${project.id}`)}</p>
          <button type="button" onClick={() => onOpen(project.id)} className="web-button">
            {t("web.openProject")}<span className="sr-only"> {project.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
};

const ProjectWheel = ({ projects, onOpen, openId, onFail }) => {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const galleryRef = useRef(null);
  const [active, setActive] = useState(0);
  const last = projects.length - 1;
  const images = projects.map(({ image }) => image).join();

  const goTo = useCallback((index) => {
    const section = sectionRef.current;
    const distance = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    scrollToTarget(top + (distance * index) / last);
  }, [last]);

  const openFront = useCallback(() => {
    const { left, top, width, height } = frameRef.current.getBoundingClientRect();
    const pictureHeight = width / galleryRef.current.meshes[active].ratio;
    onOpen(projects[active].id, { left, top: top + (height - pictureHeight) / 2, width, height: pictureHeight });
  }, [onOpen, projects, active]);

  useEffect(() => {
    let isCurrent = true;
    let stop = () => {};
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    stageRef.current.prepend(canvas);

    const start = async () => {
      const [{ Gallery }, pictures] = await Promise.all([
        import("./gallery/Gallery"),
        Promise.all(images.split(",").map(async (source) => {
          const picture = new Image();
          picture.src = source;
          await picture.decode();
          return picture;
        })),
      ]);
      if (!isCurrent) return;
      const gallery = new Gallery(canvas, pictures);
      gallery.setGround(readGround());
      galleryRef.current = gallery;
      let isVisible = false;
      const trigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: ({ isActive }) => { isVisible = isActive; },
      });
      isVisible = trigger.isActive;
      const tick = (seconds) => {
        if (!isVisible || document.hidden) return;
        const { top, height } = sectionRef.current.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
        const position = settle(progress * last);
        gallery.setProgress(position);
        setActive(Math.round(position));
        gallery.render(seconds);
      };
      gsap.ticker.add(tick);
      const resizeObserver = new ResizeObserver(() => gallery.resize());
      resizeObserver.observe(stageRef.current);
      stop = () => {
        gsap.ticker.remove(tick);
        trigger.kill();
        resizeObserver.disconnect();
        gallery.destroy();
        galleryRef.current = null;
      };
    };
    start().catch((error) => {
      console.error("The project gallery could not start:", error);
      if (isCurrent) onFail();
    });
    return () => {
      isCurrent = false;
      stop();
      canvas.remove();
    };
  }, [images, last, onFail]);

  useEffect(() => {
    galleryRef.current?.setGround(readGround());
  }, [isDark]);

  useEffect(() => {
    if (galleryRef.current) galleryRef.current.hiddenIndex = projects.findIndex(({ id }) => id === openId);
  }, [openId, projects]);

  // Dragging sideways moves the page, so scroll and drag can never disagree about where the wheel is.
  const drag = useRef(null);
  const handleDown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = { x: event.clientX, scroll: window.scrollY, moved: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handleMove = (event) => {
    const { width, height, left, top } = stageRef.current.getBoundingClientRect();
    if (galleryRef.current) {
      galleryRef.current.pointer = { x: (event.clientX - left) / width - 0.5, y: (event.clientY - top) / height - 0.5 };
    }
    if (!drag.current) return;
    const travelled = event.clientX - drag.current.x;
    drag.current.moved = Math.max(drag.current.moved, Math.abs(travelled));
    if (drag.current.moved < CLICK_SLOP) return;
    const perProject = (sectionRef.current.offsetHeight - window.innerHeight) / last;
    scrollToTarget(drag.current.scroll - (travelled / (width * 0.62)) * perProject);
  };
  const handleUp = (event) => {
    if (!drag.current) return;
    const { moved } = drag.current;
    drag.current = null;
    if (moved >= CLICK_SLOP) return;
    const frame = frameRef.current.getBoundingClientRect();
    if (event.clientX > frame.right) goTo(Math.min(last, active + 1));
    else if (event.clientX < frame.left) goTo(Math.max(0, active - 1));
    else if (event.clientY < frame.bottom && event.clientY > frame.top) openFront();
  };
  const handleCancel = () => { drag.current = null; };

  return (
    <div ref={sectionRef} className="wheel" style={{ "--projects": projects.length }}>
      <div ref={stageRef} className="wheel-stage">
        <div
          className="wheel-surface"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
        />
        <div ref={frameRef} data-frame className="wheel-frame" />
        <div className="wheel-words">
          {projects.map((project, index) => (
            <article key={project.id} className="wheel-project" data-place={Math.sign(index - active)} inert={index === active ? undefined : ""}>
              <h3 className="wheel-name"><span>{project.name}</span></h3>
              <div className="wheel-about">
                <p>{t(`web.summaries.${project.id}`)}</p>
                <button type="button" onClick={openFront} className="web-button">
                  {t("web.openProject")}<span className="sr-only"> {project.name}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
        <ul className="wheel-index">
          {projects.map((project, index) => (
            <li key={project.id}>
              <button type="button" onClick={() => goTo(index)} aria-current={index === active ? "true" : undefined}>
                <span className="sr-only">{t("web.showProject")} </span>
                <span className="wheel-index-name">{project.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

const Work = ({ projects, onOpen, openId }) => {
  const { t } = useLanguage();
  const [isWheel, setIsWheel] = useState(canPlay);
  const showList = useCallback(() => setIsWheel(false), []);
  return (
    <section id="portfolio" className="work">
      <h2 className="web-heading">{t("portfolio.title")}</h2>
      {isWheel ? (
        <ProjectWheel projects={projects} onOpen={onOpen} openId={openId} onFail={showList} />
      ) : (
        <ProjectList projects={projects} onOpen={onOpen} />
      )}
    </section>
  );
};

export default Work;
