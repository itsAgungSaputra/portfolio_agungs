import { useEffect, useRef } from "react";
import portrait from "../assets/portrait.webp";
import { cvVersions } from "../content/links";
import { useLanguage } from "../context/LanguageContext";
import { gsap, prefersReducedMotion } from "./motion";

const About = () => {
  const { t } = useLanguage();
  const sectionRef = useRef(null);
  const bio = t("hero.bio");

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const context = gsap.context(() => {
      const words = gsap.utils.toArray(".about-bio span");
      words.forEach((word) => word.classList.add("is-waiting"));
      gsap.timeline({
        scrollTrigger: {
          trigger: ".about-bio",
          start: "top 82%",
          end: "bottom 55%",
          onUpdate: ({ progress }) => words.forEach((word, index) => word.classList.toggle("is-waiting", index >= progress * words.length)),
        },
      });
      gsap.fromTo(".about-portrait img", { yPercent: -9 }, {
        yPercent: 9, ease: "none", scrollTrigger: { trigger: ".about-portrait", start: "top bottom", end: "bottom top", scrub: true },
      });
    }, sectionRef);
    return () => context.revert();
  }, [bio]);

  return (
    <section id="about" ref={sectionRef} className="about">
      <p className="about-bio">
        {bio.split(" ").map((word, index) => (
          <span key={`${word}-${index}`}>{word} </span>
        ))}
      </p>
      <div className="about-side">
        <div className="about-portrait">
          <img src={portrait} alt={t("room.portraitAlt")} loading="lazy" />
        </div>
        <ul id="cv" className="about-cv">
          {cvVersions.map((cv) => (
            <li key={cv.code}>
              <a href={cv.file} target="_blank" rel="noopener noreferrer" className="web-button">CV {cv.lang}</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default About;
