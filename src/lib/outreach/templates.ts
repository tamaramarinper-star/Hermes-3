export type Channel = "whatsapp" | "sms" | "email";

export type OutreachTemplate = {
  id: string;
  channel: Channel;
  name: string;
  subject?: string;
  body: string;
};

/** Variables disponibles: {{nombre_negocio}} {{ciudad}} {{valoracion_actual}} {{enlace_unico}} {{nombre_comercial}} */
export type TemplateVars = Partial<
  Record<"nombre_negocio" | "ciudad" | "valoracion_actual" | "enlace_unico" | "nombre_comercial", string>
>;

export function renderTemplate(text: string, vars: TemplateVars): string {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_, key: string) => (vars as Record<string, string | undefined>)[key] ?? "");
}

/** Plantillas por defecto (en producción vienen de message_templates, scope = b2b_outreach). */
export const DEFAULT_TEMPLATES: OutreachTemplate[] = [
  {
    id: "t1",
    channel: "whatsapp",
    name: "Primer contacto WhatsApp",
    body: "Hola, equipo de {{nombre_negocio}} 👋 He preparado una página para enseñaros cómo una recepcionista con IA en WhatsApp podría atender vuestras consultas 24 h y reservar citas automáticamente en {{ciudad}}. Con {{valoracion_actual}}★ ya tenéis buena reputación; esto os ayuda a no perder clientes. Echadle un vistazo (30 días gratis): {{enlace_unico}}",
  },
  {
    id: "t2",
    channel: "whatsapp",
    name: "Seguimiento tras ver la demo",
    body: "¡Hola de nuevo, {{nombre_negocio}}! Vi que pudisteis echar un ojo a la demo. ¿Os lo dejo configurado esta semana? Son 15 min y la prueba es gratis 30 días: {{enlace_unico}}",
  },
  {
    id: "t3",
    channel: "sms",
    name: "Primer contacto SMS",
    body: "{{nombre_negocio}}: os he preparado una demo de recepcionista IA por WhatsApp con 30 días gratis: {{enlace_unico}}",
  },
  {
    id: "t4",
    channel: "email",
    name: "Primer contacto Email",
    subject: "{{nombre_negocio}}: ¿cuántas consultas se os escapan al mes?",
    body: "Hola,\n\nHe preparado una página personalizada para {{nombre_negocio}} con una estimación de las consultas que podríais estar perdiendo y cómo Hermes 3 las atendería por WhatsApp 24 h.\n\nPodéis verla aquí: {{enlace_unico}}\n\nUn saludo,\n{{nombre_comercial}}",
  },
];
