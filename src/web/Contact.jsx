import { useEffect, useRef } from "react";
import SpotifyNow from "../components/SpotifyNow";
import VersionLink from "../components/VersionLink";
import { EMAIL, socialLinks, spotifyProfileUrl } from "../content/links";
import { useLanguage } from "../context/LanguageContext";
import { useContactForm, useCopyEmail } from "../hooks/useContactForm";
import { useMediaQuery } from "../hooks/useMediaQuery";
import KineticLine from "./KineticLine";
import WorkStatus from "./WorkStatus";
import { gsap, prefersReducedMotion } from "./motion";

const Contact = ({ isFallback }) => {
  const { t } = useLanguage();
  const { formData, status, handleChange, handleSubmit } = useContactForm();
  const { isCopied, copyEmail } = useCopyEmail();
  const sectionRef = useRef(null);
  const isNarrow = useMediaQuery("(max-width: 859px)");
  const call = t("contact.title");

  // The amber field opens up to the edges as it rises over the page.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const context = gsap.context(() => {
      gsap.fromTo(sectionRef.current, { clipPath: "inset(0% 14% 0% 14%)" }, {
        clipPath: "inset(0% 0% 0% 0%)",
        ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top 95%", end: "top 12%", scrub: true },
      });
    });
    return () => context.revert();
  }, []);

  const bindField = (name) => ({
    id: `contact-${name}`,
    name,
    value: formData[name],
    onChange: handleChange,
    required: true,
  });

  return (
    <section id="contact" ref={sectionRef} className="contact">
      <h2 className="contact-call">
        <span className="sr-only">{call}</span>
        {(isNarrow ? call.split(" ") : [call]).map((line) => (
          <KineticLine key={line} text={line} />
        ))}
      </h2>
      <WorkStatus />
      <div className="contact-columns">
        <form onSubmit={handleSubmit} className="contact-form">
          <label htmlFor="contact-name">{t("contact.yourName")}</label>
          <input {...bindField("name")} type="text" autoComplete="name" />
          <label htmlFor="contact-email">{t("contact.yourEmail")}</label>
          <input {...bindField("email")} type="email" autoComplete="email" />
          <label htmlFor="contact-message">{t("contact.message")}</label>
          <textarea {...bindField("message")} rows={4} />
          <button type="submit" disabled={status === "sending"} className="web-button is-strong">
            {status === "sending" ? t("contact.sending") : t("contact.send")}
          </button>
          <p role="status">
            {status === "sent" && t("contact.sent")}
            {status === "failed" && t("contact.failed")}
          </p>
        </form>
        <div className="contact-side">
          <a href={`mailto:${EMAIL}`} className="contact-email">{EMAIL}</a>
          <button type="button" onClick={copyEmail} className="web-link">
            <span aria-live="polite">{isCopied ? t("contact.copied") : t("room.copyEmail")}</span>
          </button>
          <ul className="contact-links">
            {socialLinks.map((social) => (
              <li key={social.id}>
                <a href={social.href} target="_blank" rel="noopener noreferrer" className="web-link">{social.label}</a>
              </li>
            ))}
            <li>
              <a href={spotifyProfileUrl} target="_blank" rel="noopener noreferrer" className="web-link">Spotify</a>
            </li>
          </ul>
          <SpotifyNow />
          {!isFallback && <VersionLink view="room" className="web-button">{t("room.openRoom")}</VersionLink>}
        </div>
      </div>
    </section>
  );
};

export default Contact;
