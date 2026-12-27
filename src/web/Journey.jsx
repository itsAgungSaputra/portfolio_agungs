import { useEffect, useRef } from "react";
import { getExperiences } from "../content/experience";
import { useLanguage } from "../context/LanguageContext";
import { gsap, ScrollTrigger } from "./motion";

// Narrow or short screens, and visitors who prefer stillness, get the jobs as a plain list.
const CAN_GO_SIDEWAYS = "(min-width: 860px) and (min-height: 540px) and (prefers-reduced-motion: no-preference)";
const YEAR_LAG = 0.2;

const Journey = () => {
  const { t, language } = useLanguage();
  const sectionRef = useRef(null);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(CAN_GO_SIDEWAYS, () => {
      const section = sectionRef.current;
      const track = section.querySelector(".journey-list");
      const jobs = [...track.children];
      const years = jobs.map((job) => job.querySelector(".journey-year"));
      const line = section.querySelector(".journey-line");
      section.classList.add("is-sideways");

      let distance = 0;
      let places = [];
      const measure = () => {
        distance = Math.max(0, track.scrollWidth - window.innerWidth);
        places = jobs.map((job) => job.offsetLeft);
        section.style.setProperty("--distance", `${distance}px`);
      };
      const move = (progress) => {
        const x = -distance * progress;
        gsap.set(track, { x });
        // Each year trails the job it belongs to, as something further away would.
        years.forEach((year, index) => gsap.set(year, { x: (places[index] + x) * -YEAR_LAG }));
        gsap.set(line, { scaleX: progress });
      };
      measure();
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: ({ progress }) => move(progress),
        onRefresh: ({ progress }) => move(progress),
      });
      ScrollTrigger.addEventListener("refreshInit", measure);
      ScrollTrigger.refresh();
      return () => {
        ScrollTrigger.removeEventListener("refreshInit", measure);
        trigger.kill();
        section.classList.remove("is-sideways");
        section.style.removeProperty("--distance");
        gsap.set([track, line, ...years], { clearProps: "transform" });
      };
    });
    return () => media.revert();
  }, [language]);

  return (
    <section id="experience" ref={sectionRef} className="journey">
      <div className="journey-stage">
        <h2 className="web-heading">{t("experience.title")}</h2>
        <ol className="journey-list">
          {getExperiences(t).map((job) => (
            <li key={job.id} className="journey-job">
              <span className="journey-year" aria-hidden="true">{job.period.match(/\d{4}/)[0]}</span>
              <div className="journey-words">
                <h3>{job.company}</h3>
                <p className="journey-role">{job.role}, {job.type}</p>
                <p className="journey-when">{job.period}, {job.location}</p>
                {job.highlights.length > 0 ? (
                  <ul>
                    {job.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{job.skills.join(", ")}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="journey-line" aria-hidden="true" />
      </div>
    </section>
  );
};

export default Journey;
