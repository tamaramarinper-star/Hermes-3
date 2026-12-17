export type SectorChat = {
  service: string;
  ask: string;
  duration: string;
  price: string;
};

const SECTORS: Record<string, SectorChat> = {
  peluqueria: {
    service: "corte y peinado",
    ask: "¿Tenéis hueco mañana por la tarde para un corte?",
    duration: "45 min",
    price: "25 €",
  },
  estetica: {
    service: "limpieza facial",
    ask: "Hola, ¿podría reservar una limpieza facial esta semana?",
    duration: "60 min",
    price: "45 €",
  },
  clinica: {
    service: "primera consulta",
    ask: "Buenas, ¿tenéis cita libre para una primera consulta esta semana?",
    duration: "30 min",
    price: "60 €",
  },
  dental: {
    service: "revisión y limpieza",
    ask: "Hola, ¿tenéis hueco para una revisión dental pronto?",
    duration: "40 min",
    price: "70 €",
  },
  fisioterapia: {
    service: "sesión de fisioterapia",
    ask: "¿Tenéis cita para una sesión de fisio mañana?",
    duration: "45 min",
    price: "40 €",
  },
  despacho: {
    service: "consulta inicial",
    ask: "Buenas tardes, querría una consulta inicial. ¿Qué disponibilidad tenéis?",
    duration: "30 min",
    price: "80 €",
  },
  taller: {
    service: "revisión del vehículo",
    ask: "Hola, ¿podéis revisar mi coche esta semana? Hace un ruido raro al frenar.",
    duration: "60 min",
    price: "90 €",
  },
  inmobiliaria: {
    service: "visita al inmueble",
    ask: "Hola, me interesa un piso que tenéis anunciado. ¿Podría visitarlo?",
    duration: "30 min",
    price: "gratis",
  },
};

const FALLBACK: SectorChat = {
  service: "cita",
  ask: "Hola, ¿tenéis hueco esta semana para una cita?",
  duration: "30 min",
  price: "30 €",
};

export function sectorChat(sector: string): SectorChat {
  return SECTORS[sector] ?? FALLBACK;
}
