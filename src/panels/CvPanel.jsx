import { cvVersions } from "../content/links";
import { useLanguage } from "../context/LanguageContext";

const CvPanel = () => {
  const { t } = useLanguage();
  return (
    <ul className="border-t border-line">
      {cvVersions.map((cv) => (
        <li key={cv.code} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
          <span className="text-lg font-bold">
            CV {cv.lang} <span className="text-sm font-normal text-muted">PDF</span>
          </span>
          <span className="flex gap-3">
            <a href={cv.file} target="_blank" rel="noopener noreferrer" className="action-primary">
              {t("hero.view")}
              <span className="sr-only"> CV {cv.lang}</span>
            </a>
            <a href={cv.file} download={cv.downloadName} className="action-secondary">
              {t("hero.download")}
              <span className="sr-only"> CV {cv.lang}</span>
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
};

export default CvPanel;
