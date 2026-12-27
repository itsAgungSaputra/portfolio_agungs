import VersionLink from "../components/VersionLink";
import { isOpenForWork } from "../content/links";
import { useLanguage } from "../context/LanguageContext";

/** The intro is the inside of closed eyelids: two halves that part when the visitor wakes up. */
const WakeUp = ({ isAwake, isReady, onWake }) => {
  const { t, toggleLanguage } = useLanguage();

  return (
    <div className={`wake-up ${isAwake ? "is-awake" : ""}`} inert={isAwake ? "" : undefined}>
      <div className="eyelid eyelid-top" />
      <div className="eyelid eyelid-bottom" />
      <div className="wake-up-content">
        <h1 className="text-[clamp(3.25rem,13vw,9.5rem)] font-extrabold leading-[0.98] tracking-[-0.045em]">
          Agung
          <br />
          Saputra
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-warm-200">{t("room.intro")}</p>
        {isOpenForWork && <p className="mt-3 font-semibold text-accent-dark">{t("hero.openForWork")}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" onClick={onWake} disabled={!isReady} className="action-primary disabled:opacity-70">
            {isReady ? t("room.enter") : t("room.loading")}
          </button>
          <VersionLink view="web" className="action-on-dark">
            {t("room.webVersion")}
          </VersionLink>
          <button type="button" onClick={toggleLanguage} className="action-on-dark">
            {t("room.switchLanguage")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default WakeUp;
