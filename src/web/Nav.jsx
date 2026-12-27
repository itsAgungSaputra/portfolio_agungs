import { useEffect, useRef, useState } from "react";
import VersionLink from "../components/VersionLink";
import { useLanguage } from "../context/LanguageContext";
import { useDialogFocus } from "../hooks/useDialogFocus";
import { useTheme } from "../hooks/useTheme";
import KineticLine from "./KineticLine";
import { ScrollTrigger } from "./motion";

const SECTIONS = ["portfolio", "experience", "skills", "contact"];

const Settings = () => {
  const { t, toggleLanguage } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  return (
    <>
      <button type="button" onClick={toggleLanguage} className="web-link">{t("room.switchLanguage")}</button>
      <button type="button" onClick={toggleTheme} className="web-link">
        {isDark ? t("web.lightTheme") : t("web.darkTheme")}
      </button>
    </>
  );
};

const MenuSheet = ({ onClose, isFallback }) => {
  const { t } = useLanguage();
  const { dialogRef, initialFocusRef } = useDialogFocus({ isOpen: true, onClose, fallbackSelector: "#web-menu-button" });
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={t("web.menu")} className="web-sheet">
      <button ref={initialFocusRef} type="button" onClick={onClose} className="web-link web-sheet-close">
        {t("web.closeMenu")}
      </button>
      <ul className="web-sheet-links">
        {SECTIONS.map((id) => (
          <li key={id}>
            <a href={`#${id}`} onClick={onClose}>{t(`navbar.${id}`)}</a>
          </li>
        ))}
      </ul>
      <div className="web-sheet-foot">
        <Settings />
        {!isFallback && <VersionLink view="room" className="web-link">{t("web.room")}</VersionLink>}
      </div>
    </div>
  );
};

const Nav = ({ isFallback }) => {
  const { t } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    const { classList } = headerRef.current;
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: ({ direction, scroll }) => {
        const isPastOpening = scroll() > window.innerHeight * 0.9;
        classList.toggle("is-away", isPastOpening && direction === 1);
        classList.toggle("is-grounded", isPastOpening);
        classList.toggle("is-over-contact", (document.getElementById("contact")?.getBoundingClientRect().top ?? Infinity) < headerRef.current.offsetHeight);
      },
    });
    return () => trigger.kill();
  }, []);

  return (
    <header ref={headerRef} className="web-nav">
      <a href="#home" className="web-mark" aria-label="Agung Saputra">
        <KineticLine text="AGUNG" isLive={false} />
        <KineticLine text="SAPUTRA" isLive={false} />
      </a>
      <nav aria-label={t("web.menu")} className="web-nav-links">
        {SECTIONS.map((id) => (
          <a key={id} href={`#${id}`} className="web-link">{t(`navbar.${id}`)}</a>
        ))}
        <Settings />
        {!isFallback && <VersionLink view="room" className="web-link is-strong">{t("web.room")}</VersionLink>}
      </nav>
      <button
        id="web-menu-button"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsMenuOpen(true)}
        className="web-link web-menu-button"
      >
        {t("web.menu")}
      </button>
      {isMenuOpen && <MenuSheet onClose={() => setIsMenuOpen(false)} isFallback={isFallback} />}
    </header>
  );
};

export default Nav;
