"use client";

import { useId } from "react";
import { ArrowUp, Globe2, Square } from "lucide-react";
import { classNames } from "@/lib/utils";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  busy: boolean;
  large?: boolean;
  placeholder?: string;
}

export default function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  busy,
  large,
  placeholder = "Ask a follow-up…",
}: ComposerProps) {
  const id = useId();
  const canSend = value.trim().length > 0 && !busy;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSubmit();
      }}
      className={classNames("composer", large ? "composer-large" : "composer-compact")}
    >
      <label htmlFor={id} className="sr-only">Your question</label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (canSend) onSubmit();
          }
        }}
        rows={1}
        placeholder={placeholder}
        maxLength={2000}
        className="block max-h-[180px] w-full min-w-0 resize-none bg-transparent text-base leading-6 text-ink placeholder:text-muted [field-sizing:content] focus:outline-none"
      />
      <div className="flex shrink-0 items-center justify-between gap-2">
        {large && (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-accent/10 px-2 py-1.5 text-xs font-semibold text-accent">
            <Globe2 size={14} aria-hidden="true" />
            Search the web
          </span>
        )}
        {busy ? (
          <button type="button" onClick={onStop} className="composer-submit bg-ink text-paper" aria-label="Stop answering" title="Stop answering">
            <Square size={13} fill="currentColor" />
          </button>
        ) : (
          <button type="submit" disabled={!canSend} className="composer-submit bg-accent text-accent-ink" aria-label="Ask" title="Ask (Enter)">
            <ArrowUp size={19} strokeWidth={2.3} />
          </button>
        )}
      </div>
    </form>
  );
}
