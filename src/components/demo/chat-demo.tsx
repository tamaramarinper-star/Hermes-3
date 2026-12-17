"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { track } from "@/lib/demo/track-client";
import { cn } from "@/lib/utils";

type Props = {
  slug: string;
  businessName: string;
  chat: { service: string; ask: string; duration: string; price: string };
};

type Message = { from: "client" | "bot"; text: string; time: string };

function buildScript({ businessName, chat }: Pick<Props, "businessName" | "chat">): Message[] {
  return [
    { from: "client", text: chat.ask, time: "22:47" },
    {
      from: "bot",
      text: `¡Hola! 👋 Soy la recepcionista virtual de ${businessName}. Mañana tenemos hueco a las 17:30 y a las 18:15. ¿Cuál te viene mejor?`,
      time: "22:47",
    },
    { from: "client", text: "A las 17:30, por favor", time: "22:48" },
    {
      from: "bot",
      text: `Perfecto ✅ Te he reservado ${chat.service} mañana a las 17:30 (${chat.duration} · ${chat.price}). Te escribo un rato antes para recordártelo.`,
      time: "22:48",
    },
    { from: "bot", text: `📅 Cita añadida a la agenda de ${businessName}`, time: "22:48" },
  ];
}

export function ChatDemo({ slug, businessName, chat }: Props) {
  const script = buildScript({ businessName, chat });
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  const [run, setRun] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(script.length);
      return;
    }
    setShown(0);
    let t = 700;
    script.forEach((msg, i) => {
      if (msg.from === "bot") {
        timers.current.push(setTimeout(() => setTyping(true), t));
        t += 1100;
      }
      timers.current.push(
        setTimeout(() => {
          setTyping(false);
          setShown(i + 1);
        }, t),
      );
      t += 900;
    });
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const replay = useCallback(() => {
    clear();
    setTyping(false);
    track(slug, "chat_replay");
    setRun((n) => n + 1);
  }, [slug]);

  return (
    <div className="overflow-hidden rounded-2xl border border-surface-line bg-[#EFEAE2] shadow-card">
      <div className="flex items-center gap-3 bg-[#075E54] px-4 py-3 text-white">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-white/20 text-sm font-bold">
          {businessName.charAt(0).toUpperCase()}
        </div>
        <div className="leading-tight">
          <p className="text-[15px] font-semibold">{businessName}</p>
          <p className="text-xs text-white/80">en línea · responde al instante</p>
        </div>
      </div>

      <div className="flex min-h-[340px] flex-col gap-2 p-3" aria-live="polite">
        {script.slice(0, shown).map((m, i) => (
          <div
            key={i}
            className={cn(
              "max-w-[85%] rounded-xl px-3 py-2 text-[14.5px] leading-snug shadow-sm",
              m.from === "client" ? "self-end bg-[#D9FDD3]" : "self-start bg-white",
            )}
          >
            <p>{m.text}</p>
            <p className="mt-0.5 text-right text-[10.5px] text-ink-muted">{m.time}</p>
          </div>
        ))}
        {typing && (
          <div className="self-start rounded-xl bg-white px-3 py-2 text-ink-muted shadow-sm" aria-label="Escribiendo">
            <span className="inline-flex gap-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
            </span>
          </div>
        )}
      </div>

      <button
        onClick={replay}
        className="flex w-full items-center justify-center gap-2 border-t border-black/5 bg-white/70 py-2.5 text-sm font-medium text-ink-soft hover:bg-white"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Ver la conversación otra vez
      </button>
    </div>
  );
}
