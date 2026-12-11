"use client";

import { useEffect, useId, useRef } from "react";
import { Trash2 } from "lucide-react";

/** In-app confirmation for deleting a chat. Render it only while confirming. */
export default function DeleteChatDialog({
  title,
  onConfirm,
  onCancel,
}: {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const description = useId();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      aria-describedby={description}
      onClose={onCancel}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      className="w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-rule bg-surface p-0 text-ink shadow-xl backdrop:bg-black/40"
    >
      {/* Padding lives here, so only clicks on the backdrop reach the <dialog> itself */}
      <div className="p-5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-danger/10 text-danger" aria-hidden="true">
          <Trash2 size={18} />
        </span>
        <h2 id={heading} className="mt-4 text-base font-semibold text-ink">Delete this chat?</h2>
        <p id={description} className="mt-1.5 break-words text-sm leading-relaxed text-muted">
          “{title}” will be removed from your history. This can’t be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary" autoFocus>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-danger px-3 text-sm font-semibold text-paper transition-colors hover:bg-danger/90"
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </dialog>
  );
}
