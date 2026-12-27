import { AiOutlineClose } from "react-icons/ai";
import VersionLink from "../components/VersionLink";
import { useLanguage } from "../context/LanguageContext";
import { useDialogFocus } from "../hooks/useDialogFocus";

const PanelShell = ({ title, stopId, onClose, children }) => {
  const { t } = useLanguage();
  const { dialogRef, initialFocusRef } = useDialogFocus({
    isOpen: true,
    onClose,
    fallbackSelector: "#room-menu-button",
  });

  return (
    <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="panel-title" className="panel">
      <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 md:px-8 md:pt-8">
        <h2 id="panel-title" className="text-2xl md:text-3xl font-bold tracking-tight text-balance">
          {title}
        </h2>
        <button ref={initialFocusRef} type="button" onClick={onClose} className="icon-button -mr-2 -mt-1">
          <AiOutlineClose aria-hidden="true" />
          <span className="sr-only">{t("room.close")}</span>
        </button>
      </header>
      <div className="panel-body">{children}</div>
      <footer className="panel-footer">
        <button type="button" onClick={onClose} className="action-primary">
          {t(`room.backTo.${stopId}`)}
        </button>
        <VersionLink view="web" className="text-button inline-flex items-center">
          {t("room.webVersion")}
        </VersionLink>
      </footer>
    </section>
  );
};

export default PanelShell;
