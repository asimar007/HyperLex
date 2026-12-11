"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";

/** A delete button that turns into confirm (✓) and cancel (✕) buttons in place. */
export default function DeleteChatButton({
  title,
  onConfirm,
  className,
  label,
  children,
}: {
  title: string;
  onConfirm: () => void;
  className: string;
  label?: string;
  children: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const group = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const refocusTrigger = useRef(false);

  useEffect(() => {
    if (!confirming) {
      if (refocusTrigger.current) trigger.current?.focus();
      refocusTrigger.current = false;
      return;
    }
    cancelButton.current?.focus();
    // A click anywhere else leaves confirm mode
    const onPointerDown = (event: PointerEvent) => {
      if (!group.current?.contains(event.target as Node)) setConfirming(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [confirming]);

  const cancel = () => {
    refocusTrigger.current = true;
    setConfirming(false);
  };

  if (!confirming) {
    return (
      <button ref={trigger} type="button" onClick={() => setConfirming(true)} className={className} aria-label={label}>
        {children}
      </button>
    );
  }

  return (
    <span
      ref={group}
      role="group"
      aria-label={`Delete "${title}"?`}
      className="inline-flex items-center gap-0.5 rounded-md bg-rail"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          cancel();
        }
      }}
    >
      <button
        type="button"
        onClick={onConfirm}
        className="grid h-7 w-7 place-items-center rounded-md text-danger transition-colors hover:bg-danger/10"
        aria-label="Confirm delete"
      >
        <Check size={15} aria-hidden="true" />
      </button>
      <button
        ref={cancelButton}
        type="button"
        onClick={cancel}
        className="grid h-7 w-7 place-items-center rounded-md text-muted transition-colors hover:bg-rule/60 hover:text-ink"
        aria-label="Cancel delete"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </span>
  );
}
