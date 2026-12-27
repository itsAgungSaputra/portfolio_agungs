import { useLanguage } from "../context/LanguageContext";
import { guitarStrings, pluckString } from "../room/guitarSound";

const GuitarPanel = () => {
  const { t } = useLanguage();

  const strumAcross = (event) => {
    // Touch keeps sending events to the first string it hit, so look up the one under the finger.
    if (event.buttons === 0) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-string]");
    if (!target || target.dataset.string === event.currentTarget.dataset.last) return;
    event.currentTarget.dataset.last = target.dataset.string;
    pluckString(Number(target.dataset.string));
  };

  const startStrum = (event) => {
    event.currentTarget.dataset.last = "";
    strumAcross(event);
  };

  return (
    <>
      <p className="leading-relaxed">{t("room.guitarHint")}</p>
      <div className="mt-6 touch-none select-none" onPointerDown={startStrum} onPointerMove={strumAcross}>
        {guitarStrings.map(({ note, frequency }, position) => (
          <button
            key={note}
            type="button"
            data-string={frequency}
            className="guitar-string"
            onClick={(event) => event.detail === 0 && pluckString(frequency)}
          >
            <span className="w-8 text-left text-sm tabular-nums">{note}</span>
            <svg className="h-3 flex-1" preserveAspectRatio="none" viewBox="0 0 100 12" aria-hidden="true">
              <line x1="0" x2="100" y1="6" y2="6" stroke="currentColor" strokeWidth={4.2 - position * 0.6} vectorEffect="non-scaling-stroke" />
            </svg>
          </button>
        ))}
      </div>
    </>
  );
};

export default GuitarPanel;
