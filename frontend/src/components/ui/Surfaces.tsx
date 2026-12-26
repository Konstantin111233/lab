import { useEffect, useId, useRef } from "react";
import type { BadgeProps, CardProps, ModalProps } from "./contracts";

export function Card({ children, title, className }: CardProps) {
  return <div className={`panel ${className ?? ""}`}>{title && <h2>{title}</h2>}{children}</div>;
}

export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  return <span className={`ui-badge ${tone} ${className ?? ""}`}>{children}</span>;
}

export function Modal({ open, title, children, onClose, closeDisabled, initialFocusRef, className }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const onBackdrop = useRef(false);
  useEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    const previous = document.activeElement;
    element.showModal();
    const initial = initialFocusRef?.current ?? element.querySelector<HTMLElement>("[data-initial-focus], input, select, textarea, button");
    (initial ?? element).focus();
    return () => {
      element.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open, initialFocusRef]);

  return <dialog ref={dialog} className={className} aria-labelledby={heading}
    onCancel={(event) => { event.preventDefault(); if (!closeDisabled) onClose(); }}
    onPointerDown={(event) => { onBackdrop.current = event.target === event.currentTarget; }}
    onClick={(event) => {
      if (onBackdrop.current && event.target === event.currentTarget && !closeDisabled) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }
      onBackdrop.current = false;
    }}
    onKeyDown={(event) => {
      if (event.key !== "Tab") return;
      const items = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex='0']")];
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first && last) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last && first) { event.preventDefault(); first.focus(); }
    }}>
    <h2 id={heading}>{title}</h2>{open && children}
  </dialog>;
}
