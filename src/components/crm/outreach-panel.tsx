"use client";

import { useMemo, useState } from "react";
import { Mail, MessageCircle, MessageSquareText, Phone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { mailtoUrl, smsUrl, telUrl, whatsappUrl } from "@/lib/outreach/deeplinks";
import { renderTemplate, type Channel, type OutreachTemplate } from "@/lib/outreach/templates";

export type PanelTemplate = OutreachTemplate;

export type PanelLead = {
  id: string;
  business_name: string;
  city: string | null;
  sector: string | null;
  rating: number | null;
  reviews_count: number | null;
  phone_e164: string | null;
  email: string | null;
  demo_url: string;
};

type Props = {
  lead: PanelLead;
  templates: PanelTemplate[];
  senderName: string;
  /** Si se pasa, el contacto se registra aquí (leads guardados en el dispositivo) en vez de en el servidor. */
  onLog?: (channel: string, templateId: string | null) => void;
};

const BUTTONS: { channel: Channel | "call"; label: string; aria: string; icon: typeof Mail; tone: string }[] = [
  { channel: "whatsapp", label: "WhatsApp", aria: "WhatsApp a", icon: MessageCircle, tone: "bg-[#25D366] text-white" },
  { channel: "sms", label: "SMS", aria: "SMS a", icon: MessageSquareText, tone: "bg-brand-blue text-white" },
  { channel: "email", label: "Email", aria: "Email a", icon: Mail, tone: "bg-brand-violet text-white" },
  { channel: "call", label: "Llamar", aria: "Llamar a", icon: Phone, tone: "bg-emerald-600 text-white" },
];

export function OutreachPanel({ lead, templates, senderName, onLog }: Props) {
  const [open, setOpen] = useState<Channel | null>(null);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("");

  const vars = useMemo(
    () => ({
      nombre_negocio: lead.business_name,
      ciudad: lead.city ?? "",
      valoracion_actual: lead.rating ? lead.rating.toLocaleString("es-ES", { minimumFractionDigits: 1 }) : "",
      enlace_unico: lead.demo_url,
      nombre_comercial: senderName,
    }),
    [lead, senderName],
  );

  const channelTemplates = open ? templates.filter((t) => t.channel === open) : [];

  function pick(t: OutreachTemplate) {
    setTemplateId(t.id);
    setText(renderTemplate(t.body, vars));
    setSubject(t.subject ? renderTemplate(t.subject, vars) : "");
  }

  function disabled(channel: Channel | "call") {
    if (channel === "email") return !lead.email;
    return !lead.phone_e164;
  }

  function start(channel: Channel | "call") {
    if (channel === "call") {
      if (lead.phone_e164) {
        void log("call", null);
        window.location.href = telUrl(lead.phone_e164);
      }
      return;
    }
    const first = templates.find((t) => t.channel === channel);
    setOpen(channel);
    if (first) pick(first);
    else {
      setTemplateId(null);
      setText("");
      setSubject("");
    }
  }

  async function log(channel: string, template: string | null) {
    if (onLog) {
      onLog(channel, template);
      return;
    }
    try {
      await fetch(`/api/b2b/leads/${lead.id}/outreach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, templateId: template }),
        keepalive: true,
      });
    } catch {
      /* el registro es secundario: el contacto no debe bloquearse */
    }
  }

  function send() {
    if (!open) return;
    let url: string | null = null;
    if (open === "whatsapp" && lead.phone_e164) url = whatsappUrl(lead.phone_e164, text);
    if (open === "sms" && lead.phone_e164) url = smsUrl(lead.phone_e164, text);
    if (open === "email" && lead.email) url = mailtoUrl(lead.email, subject, text);
    if (!url) return;
    void log(open, templateId);
    window.open(url, open === "whatsapp" ? "_blank" : "_self", "noopener");
    setOpen(null);
  }

  return (
    <>
      <div className="grid grid-cols-4 gap-2">
        {BUTTONS.map(({ channel, label, aria, icon: Icon, tone }) => (
          <button
            key={channel}
            aria-label={`${aria} ${lead.business_name}`}
            disabled={disabled(channel)}
            onClick={() => start(channel)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-xl font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:bg-surface-line disabled:text-ink-muted h-16 text-xs",
              tone,
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Mensaje para {lead.business_name}</h3>
              <button onClick={() => setOpen(null)} aria-label="Cerrar" className="rounded-lg p-2 text-ink-soft hover:bg-surface-soft">
                <X className="h-5 w-5" />
              </button>
            </div>

            {channelTemplates.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {channelTemplates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => pick(t)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-semibold ring-1",
                      templateId === t.id ? "bg-brand-gradient text-white ring-transparent" : "bg-surface-soft text-ink-soft ring-surface-line",
                    )}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            )}

            {open === "email" && (
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Asunto"
                className="mt-3 h-11 w-full rounded-xl border border-surface-line px-3 text-[16px]"
              />
            )}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              className="mt-3 w-full rounded-xl border border-surface-line p-3 text-[16px]"
            />
            <button onClick={send} className="mt-3 h-[52px] w-full rounded-xl bg-brand-gradient font-bold text-white">
              Abrir y enviar
            </button>
            <p className="mt-2 text-center text-xs text-ink-muted">Se abre tu app; el envío lo confirmas tú.</p>
          </div>
        </div>
      )}
    </>
  );
}
