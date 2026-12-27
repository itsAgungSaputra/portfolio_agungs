import { useEffect, useRef } from "react";

const FOCUSABLE =
  'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside a dialog, closes it with Escape, and hands focus
 * back to whatever opened it. `fallbackSelector` covers openers that unmount
 * while the dialog is up, such as items in a menu that closes itself.
 */
export const useDialogFocus = ({ isOpen, onClose, fallbackSelector }) => {
  const dialogRef = useRef(null);
  const initialFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const opener = document.activeElement;
    initialFocusRef.current?.focus({ preventScroll: true });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = dialogRef.current.querySelectorAll(FOCUSABLE);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const isOutside = !dialogRef.current.contains(document.activeElement);

      if (event.shiftKey && (isOutside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (isOutside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      const canRefocus = opener && opener !== document.body && document.contains(opener);
      const target = canRefocus ? opener : fallbackSelector && document.querySelector(fallbackSelector);
      target?.focus?.({ preventScroll: true });
    };
  }, [isOpen, fallbackSelector]);

  return { dialogRef, initialFocusRef };
};
