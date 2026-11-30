import {
  ApiError,
  type FeederSummary,
  type HistoryItem,
  type Pause,
  type Status,
} from "./api";

// Traduz os códigos do servidor em frases para quem usa o app.

const MOTIVOS: Record<string, string> = {
  // o dispositivo recusou
  limite_diario: "Limite de hoje atingido.",
  intervalo: "Ainda não deu o intervalo mínimo desde a última refeição.",
  tigela_com_racao: "A tigela ainda tem ração.",
  ocupado: "O comedouro está ocupado. Tente de novo em instantes.",
  alimentador_offline: "O comedouro está offline.",
  // regras da agenda e da configuração
  agenda_cheia: "A agenda aceita no máximo 8 refeições.",
  horario_repetido: "Há duas refeições no mesmo horário.",
  horario_invalido: "Há um horário inválido.",
  porcoes_invalidas: "As porções vão de 1 a 10 por refeição.",
  agenda_acima_do_limite: "As refeições ativas somam mais que o limite diário.",
  horarios_muito_proximos:
    "Há duas refeições ativas mais próximas que o intervalo mínimo.",
  gramas_por_porcao_invalido: "Gramas por porção: maior que 0 e até 30.",
  limite_diario_invalido: "Limite diário: de 1 a 30 porções.",
  intervalo_minimo_invalido: "Intervalo mínimo: de 15 a 720 minutos.",
  limite_tigela_invalido: "Limite da tigela: de 0 a 100 g.",
  fuso_invalido: "Fuso horário desconhecido.",
  altura_garrafa_invalida: "Altura da garrafa: de 50 a 500 mm.",
  // comedouros da conta
  apelido_invalido: "O apelido precisa ter de 1 a 30 letras.",
  limite_de_comedouros: "Cada conta tem no máximo 10 comedouros.",
  limite_de_simulados: "Cada conta tem só um comedouro simulado.",
  aparelho_indisponivel:
    "Este servidor ainda não aceita aparelhos: falta ligar o broker MQTT.",
  nao_encontrado: "Não encontrado: pode ter sido removido.",
  // pareamento
  nao_e_aparelho: "Só um comedouro de aparelho tem código.",
  // pausa e cópia da agenda
  pausa_invalida: "Escolha hoje ou um dia depois.",
  copia_invalida: "Escolha outro comedouro para copiar.",
  // pets
  nome_do_pet_invalido: "O nome precisa ter de 1 a 30 letras.",
  especie_invalida: "Escolha gato ou cachorro.",
  nascimento_invalido: "O nascimento precisa ser uma data até hoje.",
  peso_invalido: "O peso vai de 0,1 a 100 kg.",
  limite_de_pets: "Cada conta tem no máximo 20 pets.",
  foto_invalida: "Use uma foto JPEG, PNG ou WebP.",
  grande_demais: "A foto ficou grande demais. Tente outra.",
  angulos_invalidos:
    "Os ângulos vão de 0° a 180° e precisam ser diferentes entre si.",
  conflito_de_versao:
    "Outra pessoa alterou os dados ao mesmo tempo. Recarregue e tente de novo.",
  // login
  credencial_invalida: "O Google não confirmou a sua conta. Tente de novo.",
  login_google_desligado:
    "O login com Google não está configurado neste servidor.",
  nao_autenticado: "Sua sessão terminou. Entre de novo.",
  origem_invalida: "Pedido recusado por segurança. Recarregue a página.",
  // gerais
  requisicao_invalida: "Confira os campos preenchidos.",
  sem_conexao: "Sem conexão com o servidor.",
  erro_interno: "Algo deu errado no servidor. Tente de novo.",
};

export function messageFor(error: unknown, status?: Status | null): string {
  if (!(error instanceof ApiError)) return MOTIVOS.erro_interno as string;

  if (error.motivo === "tigela_com_racao") {
    const gramas = status?.tigela?.gramas;
    if (gramas !== null && gramas !== undefined) {
      return `A tigela ainda tem ${formatGrams(gramas)}.`;
    }
  }
  if (error.motivo === "ocupado" && status?.estado === "vazio") {
    return "O comedouro está parado: a última porção não saiu. Confira a garrafa e toque em “Entendi”.";
  }
  return MOTIVOS[error.motivo] ?? (MOTIVOS.erro_interno as string);
}

// Só a recusa pela tigela pode ser contornada com "servir mesmo assim".
export function canForce(error: unknown): boolean {
  return error instanceof ApiError && error.motivo === "tigela_com_racao";
}

// Os três estados do guia de UI/UX: tudo bem, aviso e problema.
export type Tone = "ok" | "warn" | "bad";

// Uma recusa (uma regra, um pedido negado, um campo errado) é aviso. Uma falha é problema.
export function toneFor(error: unknown): "warn" | "bad" {
  if (!(error instanceof ApiError)) return "bad";
  return [400, 409, 422, 429].includes(error.status) ? "warn" : "bad";
}

const CAMPOS: Record<string, string> = {
  apelido_invalido: "apelido",
  pausa_invalida: "ate",
  nome_do_pet_invalido: "nome",
  especie_invalida: "especie",
  nascimento_invalido: "nascimento",
  peso_invalido: "pesoKg",
  foto_invalida: "foto",
  grande_demais: "foto",
  gramas_por_porcao_invalido: "gramasPorPorcao",
  limite_diario_invalido: "limiteDiarioPorcoes",
  agenda_acima_do_limite: "limiteDiarioPorcoes",
  intervalo_minimo_invalido: "intervaloMinimoMin",
  horarios_muito_proximos: "intervaloMinimoMin",
  limite_tigela_invalido: "limiteTigelaGramas",
  fuso_invalido: "fusoHorario",
  altura_garrafa_invalida: "alturaGarrafaMm",
  angulos_invalidos: "anguloServir",
};

// O campo dos Ajustes que causou o erro, para a mensagem aparecer embaixo dele.
export function fieldFor(error: unknown): string | null {
  return error instanceof ApiError ? (CAMPOS[error.motivo] ?? null) : null;
}

function dayAndTime(iso: string, now: Date): { day: string; time: string } {
  const date = new Date(iso);
  const key = (d: Date) => d.toLocaleDateString("pt-BR");
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const day =
    key(date) === key(now)
      ? "hoje"
      : key(date) === key(yesterday)
        ? "ontem"
        : date.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
          });
  return { day, time: formatTime(iso) };
}

// A frase de situação: o topo da tela inicial responde "está tudo bem?" (guia de UI/UX, seção 6).
// Quando existe um problema, a frase começa por ele.
export function situation(status: Status, now: Date = new Date()): string {
  const nome = status.apelido.trim() || "O comedouro";
  const frases: string[] = [];
  const parado = status.estado === "vazio";

  if (!status.online) {
    if (status.onlineDesde) {
      const { day, time } = dayAndTime(status.onlineDesde, now);
      const desde =
        day === "hoje"
          ? `as ${time}`
          : day === "ontem"
            ? `ontem às ${time}`
            : day;
      frases.push(`Sem contato com o comedouro desde ${desde}.`);
    } else {
      frases.push("Sem contato com o comedouro.");
    }
  } else if (parado) {
    frases.push("A última porção não saiu.");
  }

  if (status.ultimaRefeicao) {
    const { day, time } = dayAndTime(status.ultimaRefeicao.hora, now);
    const quando =
      day === "hoje"
        ? `às ${time}`
        : day === "ontem"
          ? `ontem às ${time}`
          : `em ${day}, às ${time}`;
    frases.push(`${nome} serviu ${quando}.`);
  } else if (frases.length === 0) {
    frases.push("Nenhuma refeição registrada ainda.");
  }

  if (status.online && !parado) {
    const proxima = status.proximaRefeicao;
    frases.push(
      status.pausa
        ? `Agenda pausada ${pauseUntil(status.pausa, now)}.`
        : proxima
          ? `Próxima refeição ${proxima.amanha ? "amanhã " : ""}às ${proxima.hora}.`
          : "Nenhuma refeição ativa na agenda.",
    );
  }

  return frases.join(" ");
}

// O dia AAAA-MM-DD no fuso do celular, para comparar com o `ate` da pausa.
export function localDay(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

// "até hoje", "até amanhã", "até 20/11" ou "até você religar".
export function pauseUntil(pausa: Pause, now: Date = new Date()): string {
  if (pausa.ate === null) return "até você religar";
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  if (pausa.ate === localDay(now)) return "até hoje";
  if (pausa.ate === localDay(tomorrow)) return "até amanhã";
  const [, month, day] = pausa.ate.split("-");
  return `até ${day}/${month}`;
}

const SEVERITY: Record<Tone, number> = { bad: 0, warn: 1, ok: 2 };

// O estado de um comedouro no dashboard, em palavras: um ponto sozinho não vale (guia, seção 5.4).
// Uma linha só: a coisa mais grave.
export function feederState(
  feeder: FeederSummary,
  now: Date = new Date(),
): { tone: Tone; text: string } {
  if (!feeder.pareado) return { tone: "warn", text: "Esperando pareamento" };
  if (!feeder.online) return { tone: "bad", text: "Offline" };
  if (feeder.estado === "vazio") {
    return { tone: "bad", text: "A porção não saiu" };
  }

  const alerts = [...feeder.alertas].sort(
    (a, b) => SEVERITY[alertTone(a.tipo)] - SEVERITY[alertTone(b.tipo)],
  );
  const [worst] = alerts;
  if (worst) {
    const more = alerts.length - 1;
    const rest =
      more === 0 ? "" : ` e mais ${more} ${more === 1 ? "aviso" : "avisos"}`;
    return {
      tone: alertTone(worst.tipo),
      text: `${alertTitle(worst.tipo)}${rest}`,
    };
  }
  if (feeder.pausa) {
    return {
      tone: "warn",
      text: `Agenda pausada ${pauseUntil(feeder.pausa, now)}`,
    };
  }
  return { tone: "ok", text: "Tudo certo" };
}

// As legendas de um comedouro no dashboard: as refeições numa linha, a ração na outra.
export function feederDetails(
  feeder: FeederSummary,
  now: Date = new Date(),
): string[] {
  if (!feeder.pareado) return ["Toque para ver o código de pareamento."];

  const meals: string[] = [];
  if (feeder.ultimaRefeicao) {
    const { day, time } = dayAndTime(feeder.ultimaRefeicao.hora, now);
    meals.push(
      day === "hoje"
        ? `Serviu às ${time}`
        : day === "ontem"
          ? `Serviu ontem às ${time}`
          : `Serviu em ${day}`,
    );
  }
  if (feeder.pausa) {
    // Se a linha de estado já fala da pausa, não repete.
    const state = feederState(feeder, now).text;
    if (!state.startsWith("Agenda pausada")) {
      meals.push(`Agenda pausada ${pauseUntil(feeder.pausa, now)}`);
    }
  } else if (feeder.proximaRefeicao) {
    const { hora, amanha } = feeder.proximaRefeicao;
    meals.push(`Próxima ${amanha ? "amanhã " : ""}às ${hora}`);
  }

  const lines = [meals.join(" · ")];
  const days = feeder.garrafa?.diasRestantes ?? null;
  const percent = feeder.garrafa?.percentual ?? null;
  if (days !== null) {
    lines.push(
      days < 1
        ? "Ração para menos de 1 dia"
        : `Ração para ${days} ${days === 1 ? "dia" : "dias"}`,
    );
  } else if (percent !== null) {
    lines.push(`Garrafa com ${Math.round(percent)}%`);
  }
  return lines.filter(Boolean);
}

// O que tem problema primeiro, depois os avisos, depois o que está bem. Dentro de cada grupo, a ordem de antes.
export function bySeverity(
  feeders: FeederSummary[],
  now: Date = new Date(),
): FeederSummary[] {
  return [...feeders].sort(
    (a, b) =>
      SEVERITY[feederState(a, now).tone] - SEVERITY[feederState(b, now).tone],
  );
}

const ORIGENS: Record<string, string> = {
  agenda: "agenda",
  interface: "app",
  alexa: "Alexa",
};

export function originLabel(origem: string | null): string {
  return origem ? (ORIGENS[origem] ?? origem) : "";
}

const RECUSAS: Record<string, string> = {
  limite_diario: "limite diário",
  intervalo: "intervalo mínimo",
  tigela_com_racao: "tigela com ração",
  balanca: "balança",
  nivel: "sensor de nível",
};

export type HistoryLine = {
  title: string;
  detail: string;
  tone: "ok" | "warn" | "bad";
};

export function historyLine(item: HistoryItem): HistoryLine {
  const porcoes =
    item.porcoes === null
      ? ""
      : `${item.porcoes} ${item.porcoes === 1 ? "porção" : "porções"}`;
  const origem = originLabel(item.origem);
  const motivo = item.motivo ? (RECUSAS[item.motivo] ?? item.motivo) : "";
  const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");

  switch (item.tipo) {
    case "refeicao_servida":
      return {
        title: "Refeição servida",
        detail: join(
          porcoes,
          item.gramas === null ? "" : formatGrams(item.gramas),
          origem,
        ),
        tone: "ok",
      };
    case "refeicao_recusada":
      return {
        title: "Pedido recusado",
        detail: join(motivo, porcoes, origem),
        tone: "warn",
      };
    case "refeicao_adiada":
      return {
        title: "Refeição adiada",
        detail: join("tigela com ração", porcoes),
        tone: "warn",
      };
    case "refeicao_pulada":
      return {
        title: "Refeição pulada",
        detail: join("a tigela ficou com ração por 2 h", porcoes),
        tone: "bad",
      };
    case "garrafa_vazia":
      return {
        title: "A porção não saiu",
        detail: "garrafa vazia ou comporta travada",
        tone: "bad",
      };
    case "sensor_sem_leitura":
      return { title: "Sensor sem leitura", detail: motivo, tone: "bad" };
    case "reiniciou":
      return { title: "O comedouro reiniciou", detail: "", tone: "warn" };
    default:
      return { title: item.tipo, detail: "", tone: "warn" };
  }
}

const ALERTAS: Record<string, string> = {
  garrafa_baixa: "Ração acabando",
  porcao_nao_saiu: "A porção não saiu",
  refeicao_pulada: "Refeição pulada",
  sensor_sem_leitura: "Sensor sem leitura",
  reiniciou: "O comedouro reiniciou",
  offline: "Comedouro offline",
};

export function alertTitle(tipo: string): string {
  return ALERTAS[tipo] ?? tipo;
}

// Ração acabando, refeição pulada e reinício são avisos; o resto é problema.
export function alertTone(tipo: string): "warn" | "bad" {
  return ["garrafa_baixa", "refeicao_pulada", "reiniciou"].includes(tipo)
    ? "warn"
    : "bad";
}

// Os alertas que só somem quando alguém toca em "Entendi".
export function needsAcknowledge(tipo: string): boolean {
  return ["porcao_nao_saiu", "refeicao_pulada", "reiniciou"].includes(tipo);
}

export function formatGrams(gramas: number): string {
  const rounded = Math.round(gramas * 10) / 10;
  return `${rounded.toLocaleString("pt-BR")} g`;
}

export function formatTime(iso: string, timeZone?: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

// "hoje", "ontem" ou "seg., 9 de nov."
export function formatDay(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const key = (d: Date) => d.toLocaleDateString("pt-BR");
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  if (key(date) === key(now)) return "Hoje";
  if (key(date) === key(yesterday)) return "Ontem";
  return date.toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// A soma das porções ativas: o que a regra do limite diário olha.
export function activePortions(
  agenda: { porcoes: number; ativo: boolean }[],
): number {
  return agenda.filter((m) => m.ativo).reduce((sum, m) => sum + m.porcoes, 0);
}

// A idade a partir do nascimento (AAAA-MM-DD): "2 anos e 3 meses", "5 meses", "menos de 1 mês".
export function petAge(birth: string, now: Date = new Date()): string {
  const [y, mo, d] = birth.split("-").map(Number);
  if (!y || !mo || !d) return "";
  let months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - mo);
  if (now.getDate() < d) months -= 1;
  if (months < 1) return "menos de 1 mês";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const yearText = years === 1 ? "1 ano" : `${years} anos`;
  const monthText = rest === 1 ? "1 mês" : `${rest} meses`;
  if (years === 0) return monthText;
  return rest === 0 ? yearText : `${yearText} e ${monthText}`;
}

export function formatKg(kg: number): string {
  return `${kg.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg`;
}

const ESPECIES: Record<string, string> = { gato: "Gato", cachorro: "Cachorro" };

// A legenda de um pet na lista: "Gato · 3 anos · 4,2 kg".
export function petLine(
  pet: { especie: string; nascimento: string | null; pesoKg: number | null },
  now: Date = new Date(),
): string {
  return [
    ESPECIES[pet.especie] ?? pet.especie,
    pet.nascimento ? petAge(pet.nascimento, now) : null,
    pet.pesoKg === null ? null : formatKg(pet.pesoKg),
  ]
    .filter(Boolean)
    .join(" · ");
}
