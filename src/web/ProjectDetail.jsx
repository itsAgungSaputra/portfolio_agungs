import { useEffect, useLayoutEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useDialogFocus } from "../hooks/useDialogFocus";
import { gsap, prefersReducedMotion } from "./motion";

const ProjectDetail = ({ project, nextProject, origin, isOpen, onOpen, onClose, onClosed }) => {
  const { t } = useLanguage();
  const pictureRef = useRef(null);
  const groundRef = useRef(null);
  const onClosedRef = useRef(onClosed);
  const { dialogRef, initialFocusRef } = useDialogFocus({ isOpen, onClose, fallbackSelector: ".wheel-project:not([inert]) button, .work-list button" });

  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);

  // The picture travels between its place in the gallery and its place here; everything else follows it.
  useLayoutEffect(() => {
    const picture = pictureRef.current;
    const words = dialogRef.current.querySelectorAll("[data-follow]");
    const flight = () => {
      const place = picture.getBoundingClientRect();
      return {
        x: origin.left - place.left,
        y: origin.top - place.top,
        scaleX: origin.width / place.width,
        scaleY: origin.height / place.height,
      };
    };
    const isStill = prefersReducedMotion();
    const timeline = gsap.timeline();
    if (isOpen) {
      gsap.set([picture, groundRef.current, words], { clearProps: "all" });
      if (!isStill) {
        timeline.from(groundRef.current, { autoAlpha: 0, duration: 0.35, ease: "none" }, 0);
        if (origin) timeline.from(picture, { ...flight(), duration: 0.85, ease: "expo.inOut" }, 0);
        else timeline.from(picture, { autoAlpha: 0, duration: 0.4 }, 0);
        // Opacity only: something with visibility hidden could not take the focus.
        timeline.from(words, { y: 36, opacity: 0, duration: 0.6, stagger: 0.05, ease: "expo.out" }, origin ? 0.5 : 0.1);
      }
      return () => timeline.revert();
    }
    if (isStill) {
      onClosedRef.current();
      return undefined;
    }
    dialogRef.current.scrollTo(0, 0);
    timeline.to(words, { opacity: 0, duration: 0.15 }, 0);
    if (origin) timeline.to(picture, { ...flight(), duration: 0.7, ease: "expo.inOut" }, 0);
    timeline.to([groundRef.current, ...(origin ? [] : [picture])], { autoAlpha: 0, duration: 0.35, ease: "none" }, origin ? 0.3 : 0);
    timeline.call(() => onClosedRef.current());
    return () => timeline.kill();
  }, [isOpen, origin, project.id, dialogRef]);

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="project-title" className="detail" data-lenis-prevent>
      <div ref={groundRef} className="detail-ground" />
      <div className="detail-bar" data-follow>
        <button ref={initialFocusRef} type="button" onClick={onClose} className="web-button">{t("web.backToPage")}</button>
      </div>
      <img ref={pictureRef} src={project.image} alt="" className="detail-picture" />
      <div className="detail-body">
        <h2 id="project-title" className="detail-title" data-follow>{project.name}</h2>
        <div className="detail-lead" data-follow>
          <p>{project.fullDescription}</p>
          {(project.demo || project.github) && (
            <div className="detail-actions">
              {project.demo && (
                <a href={project.demo} target="_blank" rel="noopener noreferrer" className="web-button is-strong">{t("portfolio.viewDemo")}</a>
              )}
              {project.github && (
                <a href={project.github} target="_blank" rel="noopener noreferrer" className="web-button">{t("portfolio.viewCode")}</a>
              )}
            </div>
          )}
        </div>
        <dl className="detail-facts" data-follow>
          <dt>{project.category}</dt>
          <dd>{project.year}</dd>
          <dt>{t("portfolio.technologies")}</dt>
          <dd>{project.tags.join(", ")}</dd>
        </dl>
        <div className="detail-features" data-follow>
          <h3>{t("portfolio.features")}</h3>
          <ul>
            {project.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={() => {
            onOpen(nextProject.id);
            dialogRef.current.scrollTo(0, 0);
            initialFocusRef.current.focus({ preventScroll: true });
          }}
          className="detail-next"
          data-follow
        >
          <span>{t("web.nextProject")}</span>
          <span className="detail-next-name">{nextProject.name}</span>
        </button>
      </div>
    </div>
  );
};

export default ProjectDetail;
