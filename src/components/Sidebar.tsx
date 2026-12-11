"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Compass, History, MessageSquare, Newspaper, Plus, Trash2 } from "lucide-react";
import { useChat } from "@/context/ChatProvider";
import { classNames } from "@/lib/utils";
import type { Conversation } from "@/types";
import DeleteChatDialog from "./DeleteChatDialog";
import Logo from "./Logo";

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const recentHeading = useId();
  const { hydrated, conversations, activeId, busyTurnId, setActiveId, deleteConversation } = useChat();
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);

  const recent = useMemo(
    () => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations]
  );

  const newResearch = () => {
    setActiveId(null);
    onNavigate?.();
  };

  return (
    <nav className="flex h-full flex-col px-4 pb-5" aria-label="Main navigation">
      <div className="flex h-[65px] shrink-0 items-center px-2">
        <Link href="/" onClick={newResearch} aria-label="HyperLex home">
          <Logo />
        </Link>
      </div>

      <Link href="/" className="btn-primary mt-5 min-h-11 w-full justify-start rounded-xl px-3.5" onClick={newResearch}>
        <Plus size={18} aria-hidden="true" />
        New research
      </Link>

      <ul className="mt-6 space-y-1">
        {[
          { href: "/", label: "Research", icon: Compass, onClick: newResearch },
          { href: "/hackernews", label: "Hacker News", icon: Newspaper, onClick: onNavigate },
        ].map(({ href, label, icon: Icon, onClick }) => {
          const selected = pathname === href;
          return (
            <li key={href}>
              <Link href={href} className="nav-item" aria-current={selected ? "page" : undefined} onClick={onClick}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>

      <section className="mt-6 flex min-h-0 flex-1 flex-col border-t border-rule pt-5" aria-labelledby={recentHeading}>
        <h2 id={recentHeading} className="section-label px-2.5">History</h2>
        <div className="mt-2 min-h-0 flex-1 overflow-y-auto px-1">
          {hydrated && recent.length === 0 && (
            <div className="flex items-start gap-2.5 rounded-xl px-2 py-2.5 text-[13px] leading-5 text-muted">
              <History size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p>Your research history will appear here.</p>
            </div>
          )}
          <ul className="space-y-1">
            {recent.map((conversation) => {
              const isActive = pathname === "/" && conversation.id === activeId;
              const isWorking = conversation.turns.some((turn) => turn.id === busyTurnId);
              return (
                <li key={conversation.id} className="group relative">
                  <Link
                    href="/"
                    onClick={() => {
                      setActiveId(conversation.id);
                      onNavigate?.();
                    }}
                    className={classNames("nav-item min-h-10 gap-2.5 px-2 pr-10 text-[13px]", isActive && "bg-accent/10 text-accent")}
                    aria-current={isActive ? "true" : undefined}
                    title={conversation.title}
                  >
                    {isWorking ? (
                      <span className="pulse-dot mx-1 shrink-0" role="img" aria-label="Working" />
                    ) : (
                      <MessageSquare size={15} className="shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{conversation.title}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(conversation)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted opacity-0 transition-opacity hover:bg-danger/10 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                    aria-label={`Delete ${conversation.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {pendingDelete && (
        <DeleteChatDialog
          title={pendingDelete.title}
          onConfirm={() => {
            setPendingDelete(null);
            deleteConversation(pendingDelete.id);
          }}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </nav>
  );
}
