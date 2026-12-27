import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { objectIds } from "./stops";

const RoomMenu = ({ onSelect, onHover }) => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointer = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKey = (event) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const select = (id) => {
    setIsOpen(false);
    onHover(id, false);
    onSelect(id);
  };

  return (
    <nav ref={wrapperRef} aria-label={t("room.menu")} className="relative">
      <button
        ref={buttonRef}
        id="room-menu-button"
        type="button"
        aria-expanded={isOpen}
        aria-controls="room-menu"
        onClick={() => setIsOpen((current) => !current)}
        className="hud-button"
      >
        {t("room.menu")}
      </button>
      {isOpen && (
        <ul id="room-menu" className="hud-menu">
          {objectIds.map((id) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => select(id)}
                onPointerEnter={() => onHover(id, true)}
                onPointerLeave={() => onHover(id, false)}
                onFocus={() => onHover(id, true)}
                onBlur={() => onHover(id, false)}
              >
                <span className="font-bold">{t(`room.objects.${id}.title`)}</span>
                <span className="text-sm text-muted">{t(`room.objects.${id}.thing`)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
};

export default RoomMenu;
