import { afterEach, describe, expect, it } from "vitest";
import { buildTestSystem } from "../test-support.js";

type TestSystem = Awaited<ReturnType<typeof buildTestSystem>>;

// São 12:00 de 10/11/2026 em Brasília (NOON).
const TODAY = "2026-11-10";
const cafe = { hora: "07:30", porcoes: 2, ativo: true };
const jantar = { hora: "18:00", porcoes: 3, ativo: true };

const BIA = {
  sub: "google-bia",
  email: "bia@example.com",
  name: "Bia",
  picture: null,
};

let t: TestSystem;

afterEach(async () => {
  await t.system.catalog.close();
  await t.app.close();
});

const status = async (base = t.base) =>
  (await t.inject({ method: "GET", url: `${base}/status` })).json();

async function setSchedule(base: string, agenda: object[]) {
  const res = await t.inject({
    method: "PUT",
    url: `${base}/schedules`,
    payload: agenda,
  });
  expect(res.statusCode).toBe(200);
}

const pause = (ate: unknown) =>
  t.inject({ method: "PUT", url: `${t.base}/pausa`, payload: { ate } });

describe("pausa da agenda (D19)", () => {
  it("PUT /pausa até um dia: a agenda, o status e a configuração mostram a pausa", async () => {
    t = await buildTestSystem();
    await setSchedule(t.base, [cafe, jantar]);

    const res = await pause("2026-11-12");
    await t.device.settled();

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      versao: 3,
      agenda: [cafe, jantar],
      pausa: { ate: "2026-11-12" },
    });
    const s = await status();
    expect(s.pausa).toEqual({ ate: "2026-11-12" });
    // Pausada além de hoje: nenhuma refeição nas próximas horas.
    expect(s.proximaRefeicao).toBeNull();
    // A pausa vai para o aparelho na configuração, como qualquer troca.
    expect(s.config).toMatchObject({ versao: 3, sincronizado: true });
  });

  it("até eu religar: ate null", async () => {
    t = await buildTestSystem();

    const res = await pause(null);

    expect(res.json().pausa).toEqual({ ate: null });
    expect((await status()).pausa).toEqual({ ate: null });
  });

  it("pausada só até hoje: a próxima refeição é a primeira de amanhã", async () => {
    t = await buildTestSystem();
    await setSchedule(t.base, [cafe, jantar]);

    await pause(TODAY);

    expect((await status()).proximaRefeicao).toEqual({
      hora: "07:30",
      porcoes: 2,
      amanha: true,
    });
  });

  it("uma pausa que já passou não aparece mais", async () => {
    t = await buildTestSystem();
    await pause(TODAY);

    t.clock.advanceMinutes(24 * 60);

    expect((await status()).pausa).toBeNull();
    const schedules = await t.inject({
      method: "GET",
      url: `${t.base}/schedules`,
    });
    expect(schedules.json().pausa).toBeNull();
  });

  it("DELETE /pausa religa a agenda", async () => {
    t = await buildTestSystem();
    await pause(null);

    const res = await t.inject({ method: "DELETE", url: `${t.base}/pausa` });

    expect(res.statusCode).toBe(200);
    expect(res.json().pausa).toBeNull();
    expect((await status()).pausa).toBeNull();
  });

  it("o 'hoje' da pausa é o do fuso do comedouro: às 22:30 de Brasília, ainda dá para pausar até o dia 10", async () => {
    // 01:30 UTC do dia 11 = 22:30 do dia 10 em Brasília.
    t = await buildTestSystem({ now: new Date("2026-11-11T01:30:00.000Z") });

    const res = await pause(TODAY);

    expect(res.statusCode).toBe(200);
  });

  it("até ontem: 422 pausa_invalida, e nada muda", async () => {
    t = await buildTestSystem();

    const res = await pause("2026-11-09");

    expect(res.statusCode).toBe(422);
    expect(res.json().motivo).toBe("pausa_invalida");
    expect((await status()).pausa).toBeNull();
  });

  it("sem o campo ate: 400", async () => {
    t = await buildTestSystem();

    const res = await t.inject({
      method: "PUT",
      url: `${t.base}/pausa`,
      payload: {},
    });

    expect(res.statusCode).toBe(400);
  });
});

describe("copiar a agenda de outro comedouro (D20)", () => {
  // A Cozinha (simulada) tem agenda e limites próprios; a Sala é um aparelho novo.
  async function withTwoFeeders() {
    t = await buildTestSystem({ supportsHardware: true });
    await setSchedule(t.base, [cafe, jantar]);
    const config = (
      await t.inject({ method: "GET", url: `${t.base}/config` })
    ).json().config;
    await t.inject({
      method: "PUT",
      url: `${t.base}/config`,
      payload: {
        ...config,
        limiteDiarioPorcoes: 8,
        intervaloMinimoMin: 90,
        limiteTigelaGramas: 5,
        gramasPorPorcao: 9,
      },
    });
    const created = await t.inject({
      method: "POST",
      url: "/v1/comedouros",
      payload: { apelido: "Sala", tipo: "aparelho" },
    });
    return `/v1/comedouros/${created.json().comedouro.id}`;
  }

  it("POST /copiar traz os horários e os limites, e não a calibração", async () => {
    const sala = await withTwoFeeders();

    const res = await t.inject({
      method: "POST",
      url: `${sala}/copiar`,
      payload: { de: t.runtime.id },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      versao: 2,
      agenda: [cafe, jantar],
      pausa: null,
    });
    const config = (
      await t.inject({ method: "GET", url: `${sala}/config` })
    ).json().config;
    expect(config).toMatchObject({
      limiteDiarioPorcoes: 8,
      intervaloMinimoMin: 90,
      limiteTigelaGramas: 5,
      gramasPorPorcao: 6, // o padrão: gramas por porção é de cada aparelho
    });
  });

  it("ao criar, copiarDe já traz a agenda", async () => {
    await withTwoFeeders();

    const res = await t.inject({
      method: "POST",
      url: "/v1/comedouros",
      payload: { apelido: "Quarto", tipo: "aparelho", copiarDe: t.runtime.id },
    });

    expect(res.statusCode).toBe(201);
    const quarto = `/v1/comedouros/${res.json().comedouro.id}`;
    const schedules = (
      await t.inject({ method: "GET", url: `${quarto}/schedules` })
    ).json();
    expect(schedules.agenda).toEqual([cafe, jantar]);
  });

  it("copiar de um comedouro de outra conta: 404", async () => {
    t = await buildTestSystem();
    const bia = await t.loginAs(BIA);
    const hers = await t.injectAs(bia.cookie, {
      method: "POST",
      url: "/v1/comedouros",
      payload: { apelido: "Quarto", tipo: "simulado" },
    });

    const res = await t.inject({
      method: "POST",
      url: `${t.base}/copiar`,
      payload: { de: hers.json().comedouro.id },
    });

    expect(res.statusCode).toBe(404);
  });

  it("ao criar, copiarDe de outra conta: 404, e nada é criado", async () => {
    t = await buildTestSystem({ supportsHardware: true });
    const bia = await t.loginAs(BIA);
    const hers = await t.injectAs(bia.cookie, {
      method: "POST",
      url: "/v1/comedouros",
      payload: { apelido: "Quarto", tipo: "simulado" },
    });

    const res = await t.inject({
      method: "POST",
      url: "/v1/comedouros",
      payload: {
        apelido: "Sala",
        tipo: "aparelho",
        copiarDe: hers.json().comedouro.id,
      },
    });

    expect(res.statusCode).toBe(404);
    const list = await t.inject({ method: "GET", url: "/v1/comedouros" });
    expect(list.json().comedouros).toHaveLength(1);
  });

  it("copiar dele mesmo: 422 copia_invalida", async () => {
    t = await buildTestSystem();

    const res = await t.inject({
      method: "POST",
      url: `${t.base}/copiar`,
      payload: { de: t.runtime.id },
    });

    expect(res.statusCode).toBe(422);
    expect(res.json().motivo).toBe("copia_invalida");
  });
});

describe("o resumo de cada comedouro, para o dashboard", () => {
  it("GET /v1/comedouros traz última e próxima refeição, garrafa, avisos e pausa", async () => {
    t = await buildTestSystem();
    await setSchedule(t.base, [cafe, jantar]);
    await t.inject({
      method: "POST",
      url: `${t.base}/feed`,
      payload: { porcoes: 1 },
    });
    await t.device.settled();

    const res = await t.inject({ method: "GET", url: "/v1/comedouros" });

    const [cozinha] = res.json().comedouros;
    expect(cozinha).toEqual({
      id: t.runtime.id,
      apelido: "Cozinha",
      tipo: "simulado",
      criadoEm: expect.any(String),
      online: true,
      pareado: true,
      estado: "servindo",
      alertas: [
        {
          tipo: "reiniciou",
          mensagem: expect.any(String),
          desde: expect.any(String),
        },
      ],
      ultimaRefeicao: {
        hora: "2026-11-10T15:00:00.000Z",
        porcoes: 1,
        gramas: 6,
        origem: "interface",
      },
      proximaRefeicao: { hora: "18:00", porcoes: 3, amanha: false },
      // 894 g de 900 g; 5 porções de 6 g por dia = 30 g por dia.
      garrafa: { percentual: 99, diasRestantes: 29 },
      pausa: null,
    });
  });

  it("um aparelho que ainda não conectou: sem estado e sem garrafa", async () => {
    t = await buildTestSystem({ supportsHardware: true });

    const res = await t.inject({
      method: "POST",
      url: "/v1/comedouros",
      payload: { apelido: "Sala", tipo: "aparelho" },
    });

    expect(res.json().comedouro).toMatchObject({
      online: false,
      pareado: false,
      estado: null,
      garrafa: null,
      ultimaRefeicao: null,
      proximaRefeicao: null,
      alertas: [],
    });
  });
});
