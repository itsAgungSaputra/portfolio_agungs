import { isOpenForWork } from "../content/links";
import { useLanguage } from "../context/LanguageContext";

const WorkStatus = () => {
  const { t } = useLanguage();
  if (!isOpenForWork) return null;
  return <a href="#contact" className="web-link web-status">{t("hero.openForWork")}</a>;
};

export default WorkStatus;
