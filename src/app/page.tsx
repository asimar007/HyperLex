"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import Composer from "@/components/Composer";
import DeleteChatDialog from "@/components/DeleteChatDialog";
import Landing from "@/components/Landing";
import Thread from "@/components/Thread";
import { useChat } from "@/context/ChatProvider";
import Loading from "./loading";

export default function Home() {
  const { hydrated, active, busyTurnId, ask, stop, deleteConversation } = useChat();
  const [input, setInput] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const submit = () => {
    ask(input);
    setInput("");
  };

  if (!hydrated) return <Loading />;

  if (!active || active.turns.length === 0) {
    return <Landing input={input} setInput={setInput} onSubmit={submit} />;
  }

  return (
    <div className="workspace-container flex min-h-[calc(100dvh-65px)] flex-col !pt-4 sm:!pt-6">
      <div className="flex items-center justify-between gap-2 border-b border-rule pb-3">
        <h1 className="section-label">Conversation</h1>
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          className="btn-quiet min-h-8 hover:bg-danger/10 hover:text-danger"
        >
          <Trash2 size={14} aria-hidden="true" />
          Delete chat
        </button>
      </div>

      <Thread conversation={active} />
      <div className="sticky bottom-0 z-20 mt-auto bg-gradient-to-t from-paper from-75% to-paper/0 pb-3 pt-5">
        <div className="max-w-[43rem]">
          <Composer value={input} onChange={setInput} onSubmit={submit} onStop={stop} busy={busyTurnId !== null} />
          <p className="mt-2 text-center text-[11px] text-muted">Verify important claims against the sources.</p>
        </div>
      </div>

      {confirmingDelete && (
        <DeleteChatDialog
          title={active.title}
          onConfirm={() => {
            setConfirmingDelete(false);
            deleteConversation(active.id);
          }}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </div>
  );
}
