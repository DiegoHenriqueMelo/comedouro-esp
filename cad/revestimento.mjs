// Revestimento do M9: pedestal com a balança e a eletrônica, capa da torre, coluna da tampa, tampa com o
// sensor de nível, prato da balança e bico. Usa as mesmas coordenadas do kit (kit.mjs), subidas pela altura
// do pedestal: o pé da coluna do kit apoia no tampo do pedestal.
import {
  box,
  CrossSection,
  circle,
  cyl,
  cylX,
  cylY,
  DEG,
  extrudarYZ,
  gusset,
  hex,
  Manifold,
  poly,
  prismaYZ,
  rect,
  rosca,
  rrect,
  uniao,
} from "./base.mjs";
import * as K from "./kit.mjs";
import { MEDIDAS as M } from "./medidas.mjs";

const { P, F, E } = K;
const C = P.coluna;
const T = 2.5; // parede das cascas
const ext = (cs, z0, z1) => Manifold.extrude(cs, z1 - z0).translate([0, 0, z0]);
const dentroDe = (cs, d) => cs.offset(-d, "Round", 2, 64);

/* ===================== MEDIDAS DO REVESTIMENTO ===================== */
export const H = 63; // tampo do pedestal: a tigela fica com a borda a ~10 cm do chão
const PED_FUNDO = 3; // o fundo vai de 3 a 6 mm; embaixo, pés de borracha de 3 mm
const ZF = PED_FUNDO + 3; // face de cima do fundo
const TAMPO = 3; // espessura do tampo do pedestal

// capa da torre, em volta do mecanismo do kit
export const CAPA = {
  x0: C.x - C.esp - 3 - T, // atrás da espinha da coluna
  x1: F[0] + K.rAba + 2 + T, // depois da aba da garganta
  yTras: -(K.yTrilho[1] + 7 + T), // atrás do trilho de trás
  yFrente: P.raioLeque + 3.5 + T, // na frente da comporta e da mesa
  yFrenteBaixa: C.peMeiaLarg + 3 + T, // na frente do pé da coluna
  zRampa: 103, // a frente de baixo vira rampa a 45° aqui, logo acima da borda da tigela
  zJunta: 142, // a capa de cima apoia na de baixo aqui, abaixo da mesa
  aba: 4, // aba que centraliza a capa de cima
  raio: 15,
  raioBaixo: 8, // cantos da frente de baixo: com 15, a parede encosta no canto do pé da coluna
};
CAPA.zTopo = H + K.zAba + 1.8 + 4; // tampo de 4 mm logo acima da coluna e dos trilhos (gato em cima)
CAPA.furoTopo = K.rAba + 2; // a garganta sai por cima, pelo furo da garrafa
// parafusos que prendem a capa de baixo no pedestal
CAPA.abas = [
  [CAPA.x0 + T + 5, CAPA.yTras + T + 5],
  [CAPA.x1 - T - 5, CAPA.yTras + T + 5],
  [CAPA.x1 - T - 5, CAPA.yFrenteBaixa - T - 5],
];

const X0 = (CAPA.x0 + CAPA.x1) / 2; // eixo do pedestal e da tigela

// coluna da tampa: atrás da capa, alinhada com a garrafa
export const ESP = {
  x0: F[0] - 30,
  x1: F[0] + 30,
  yFrente: CAPA.yTras - 1.5,
  r: 6,
  lingua: 15,
};
ESP.yTras = ESP.yFrente - 42;

// garganta embutida na capa de cima: o funil desce até 1 mm acima da comporta; no topo, o encaixe do tubo
export const GARGANTA = {
  zBoca: H + K.zGarganta,
  rBoca: K.rBocaGarganta,
  parede: P.garganta.parede,
  encaixe: 17, // profundidade do encaixe com rosca, no tampo da capa
  paredeEncaixe: 3,
};
// reservatório: 2 tubos iguais, rosqueados um no outro e o de baixo na garganta
export const TUBO = {
  rInterno: 52, // como a garrafa de 2 L
  parede: 3,
  rosca: { raiz: 49, prof: 2.5, passo: 6, folga: 0.4 }, // rosca direita, trapezoidal a 45°
  pescoco: 16, // o pescoço com rosca, embaixo, entra 16 mm no encaixe de 17
  rPescoco: 46, // por dentro do pescoço
};
TUBO.rFora = TUBO.rInterno + TUBO.parede;
TUBO.rCrista = TUBO.rosca.raiz + TUBO.rosca.folga; // por dentro de um encaixe com rosca
TUBO.rLiso = TUBO.rCrista - 0.3; // parede lisa logo abaixo de um encaixe: a rosca corta além dela, sem face com face
GARGANTA.zEncaixe = CAPA.zTopo - GARGANTA.encaixe;
GARGANTA.zCone = GARGANTA.zBoca + (TUBO.rLiso - GARGANTA.rBoca) / K.abreCone; // onde o cone acaba
// litros do reservatório com corpo de `corpo` mm em cada tubo (garganta incluída), contando cilindros e cones
function litros(corpo) {
  const g = GARGANTA,
    t = TUBO,
    r0 = g.rBoca,
    rc = t.rCrista,
    hc = g.zCone - g.zBoca;
  const cone = (Math.PI / 3) * hc * (r0 * r0 + r0 * rc + rc * rc);
  const reto = Math.PI * rc * rc * (g.zEncaixe - g.zCone);
  const pescoco = Math.PI * t.rPescoco ** 2 * g.encaixe; // o pescoço do tubo dentro de cada encaixe
  const corpos = 2 * Math.PI * t.rInterno ** 2 * (corpo - g.encaixe);
  const encaixeDeCima = Math.PI * rc * rc * g.encaixe;
  return (cone + reto + 2 * pescoco + corpos + encaixeDeCima) / 1e6;
}
TUBO.corpo = 60;
while (litros(TUBO.corpo) < M.reservatorioLitros) TUBO.corpo += 1;
TUBO.litros = litros(TUBO.corpo);
TUBO.altura = TUBO.pescoco + TUBO.corpo; // altura de cada peça
TUBO.zBase = [0, 1].map((k) => CAPA.zTopo + k * TUBO.corpo); // onde o ombro de cada tubo apoia
TUBO.topo = CAPA.zTopo + 2 * TUBO.corpo;

export const TAMPA = {
  esp: 6,
  raio: TUBO.rFora + 2,
  encaixe: { alt: 4, folga: 0.6 }, // anel embaixo da tampa que entra no encaixe do tubo de cima
};
TAMPA.zBase = TUBO.topo + 0.2;
TAMPA.zTopo = TAMPA.zBase + TAMPA.esp;
// dobradiça: eixo ao longo de x, 5 mm abaixo do topo da tampa. Os nós ficam todos embaixo da tampa,
// então ela imprime de cabeça para baixo, sem suporte, e abre até ~110° sem bater na coluna
TAMPA.eixo = [ESP.yFrente + 6, TAMPA.zTopo - 5];
ESP.topo = TAMPA.zTopo;
ESP.juntas = [1, 2].map((k) => H + ((ESP.topo - H) * k) / 3);

export const PED = {
  x0: X0 - 85,
  x1: X0 + 85,
  yTras: ESP.yTras - 3,
  ySplit: CAPA.yFrenteBaixa - T / 2, // as duas metades se encontram embaixo da frente da capa
  raioFrente: 85,
  raio: 15,
};

export const PRATO = {
  r: M.tigela.borda / 2 + 5,
  z0: H - 7,
  z1: H + 1,
  rebaixo: 2,
};
PRATO.furo = PRATO.r + 2; // 2 mm de folga em volta
export const TIG = { x: X0, y: PED.ySplit + T + 1.5 + PRATO.furo };
TIG.z = PRATO.z1 - PRATO.rebaixo; // a tigela apoia no fundo do rebaixo do prato
TIG.borda = TIG.z + M.tigela.altura;

// célula de carga de 5 kg (80 × 12,7 × 12,7, dois furos em cada ponta, a 5 e 20 mm da ponta)
export const CEL = { L: 80, A: 12.7, x0: X0 - 12.5, z0: 30, furos: [5, 20] };
const furosLivre = CEL.furos.map((d) => CEL.x0 + d); // ponta livre, embaixo do centro do prato
const furosFixo = CEL.furos.map((d) => CEL.x0 + CEL.L - d); // ponta fixa, no apoio do fundo
// batentes: parafuso M3 no prato, encostando num pino do fundo se o gato fizer força
const BATENTES = [60, 180, 300].map((a) => [
  TIG.x + 62 * Math.cos(a * DEG),
  TIG.y + 62 * Math.sin(a * DEG),
]);
const zPinoBatente = PRATO.z0 - 4;

// bico redondo, da capa de baixo com bico numa peça só (capaBaixoComBico)
export const BICO_REDONDO = {
  folgaMesa: 0.2, // a boca fica 0,2 mm abaixo da mesa, que apoia nela
  bocaR: P.mesa.furoSaidaR + 0.5, // um pouco maior que o furo da mesa: nenhum degrau no caminho da ração
  saidaR: 14, // saída redonda de Ø 28, mais de 3 vezes o grão
  parede: 2.5,
  yPonta: 57, // borda de baixo da saída, já para dentro da tigela
  avanco: 4, // quanto a saída avança para fora da rampa
  berco: { raio: 27, folga: 0.4, alt: 3 }, // beirada que abraça o canto da mesa por fora
  apoio: { x: [53, 57], yFim: -28 }, // mão-francesa que segura o outro lado da mesa
};
const zMesaG = H + K.zMesa;

// furos e pilares de parafuso (pilar com furo-guia para parafuso M3 entrando no plástico)
const furo = (x, y, z0, h, d) => cyl(x, y, z0, h, d / 2, d / 2, 32);
const pilar = (x, y) => cyl(x, y, ZF, H - TAMPO - ZF + 0.5, 4.5, 4.5, 48);
const guia = (x, y) => furo(x, y, ZF - 1, 13, 2.7);
const porca = (x, y, z0, h) =>
  Manifold.extrude(hex(5.7), h).translate([x, y, z0]); // M3

/* ===================== PEDESTAL ===================== */
const contornoTras = () =>
  CrossSection.union([
    rrect(PED.x0, PED.x1, PED.yTras, PED.ySplit, PED.raio),
    rect(PED.x0, PED.x1, PED.yTras + PED.raio, PED.ySplit),
  ]);
const contornoFrente = () =>
  CrossSection.union([
    rect(PED.x0, PED.x1, PED.ySplit, TIG.y),
    circle(TIG.x, TIG.y, PED.raioFrente, 180),
  ]).intersect(rect(PED.x0, PED.x1, PED.ySplit, TIG.y + PED.raioFrente + 1));
// caixa sem fundo: tampo em cima, paredes até embaixo (o fundo é outra peça)
function casca(O) {
  return ext(O, ZF, H).subtract(ext(dentroDe(O, T), ZF - 1, H - TAMPO));
}
const pilaresTras = [
  [PED.x0 + 6, PED.yTras + 6],
  [PED.x1 - 6, PED.yTras + 6],
  [PED.x0 + 6, 15],
  [PED.x1 - 6, 15],
];
const pilaresFrente = [
  [PED.x0 + 6, PED.ySplit + 6],
  [PED.x1 - 6, PED.ySplit + 6],
  ...[30, 150].map((a) => [
    TIG.x + 78.5 * Math.cos(a * DEG),
    TIG.y + 78.5 * Math.sin(a * DEG),
  ]),
];
// as duas metades se parafusam pela parede do meio, e o cabo da balança passa por ela
const furosDaJunta = (y0) => [
  ...[
    [-30, 40],
    [X0, 45],
    [95, 40],
  ].map(([x, z]) => cylY(x, y0 - 1, z, T + 2, 1.7, 24)),
  cylY(60, y0 - 1, 25, T + 2, 8, 48),
];
const ESP_PARAF = [
  [ESP.x0 - 5, ESP.yFrente - 4],
  [ESP.x1 + 5, ESP.yFrente - 4],
  [ESP.x0 - 5, ESP.yTras + 3],
  [ESP.x1 + 5, ESP.yTras + 3],
];
const FURO_SERVO = [-15, -52]; // cabo do servo desce para o pedestal, por dentro da capa
const FURO_SENSOR = [F[0], (ESP.yFrente + ESP.yTras) / 2]; // cabo do sensor de nível desce pela coluna da tampa
const ENTRADA_5V = PED.x1 - 25;

export function pedestalTras() {
  let m = casca(contornoTras());
  // assento da coluna do kit: tampo de 8 mm embaixo do pé, colado na parede da esquerda e na do meio
  m = m.add(
    box(
      PED.x0 + T - 0.5,
      C.pe + 3,
      -(C.peMeiaLarg + 3),
      PED.ySplit - T + 0.5,
      H - 8,
      H - TAMPO + 0.5,
    ),
  );
  m = m.add(uniao(pilaresTras.map(([x, y]) => pilar(x, y))));
  const furos = [
    ...pilaresTras.map(([x, y]) => guia(x, y)),
    ...C.peFuros.map(([x, y]) => furo(x, y, H - 12, 15, 4.5)), // pé da coluna: M4 com porca embaixo
    ...CAPA.abas.map(([x, y]) => furo(x, y, H - 8, 12, 3.4)),
    ...ESP_PARAF.map(([x, y]) => furo(x, y, H - 8, 12, 3.4)),
    furo(FURO_SERVO[0], FURO_SERVO[1], H - 12, 15, 14),
    furo(FURO_SENSOR[0], FURO_SENSOR[1], H - 12, 15, 16),
    // entrada do cabo de 5 V, rente ao chão, na parede de trás
    box(
      ENTRADA_5V - 4.5,
      ENTRADA_5V + 4.5,
      PED.yTras - 1,
      PED.yTras + T + 1,
      ZF - 1,
      ZF + 9,
    ),
    ...furosDaJunta(PED.ySplit - T),
  ];
  return m.subtract(uniao(furos));
}

export function pedestalFrente() {
  let m = casca(contornoFrente());
  m = m.add(uniao(pilaresFrente.map(([x, y]) => pilar(x, y))));
  const furos = [
    ...pilaresFrente.map(([x, y]) => guia(x, y)),
    furo(TIG.x, TIG.y, H - TAMPO - 1, TAMPO + 2, 2 * PRATO.furo), // vão do prato da balança
    ...furosDaJunta(PED.ySplit),
  ];
  return m.subtract(uniao(furos));
}

// fundo: chapa de 3 mm, presa com 4 parafusos M3 nos pilares
function chapaFundo(O, pilares) {
  return ext(O, PED_FUNDO, ZF).subtract(
    uniao(pilares.map(([x, y]) => furo(x, y, PED_FUNDO - 1, 5, 3.4))),
  );
}
// par de rasgos para uma abraçadeira de nylon (a eletrônica fica presa no fundo)
const rasgos = (x, y) =>
  uniao(
    [-1, 1].map((s) =>
      box(
        x + s * 4.4 - 1.1,
        x + s * 4.4 + 1.1,
        y - 2.5,
        y + 2.5,
        PED_FUNDO - 1,
        ZF + 1,
      ),
    ),
  );
export function fundoTras() {
  const ancoras = [
    [55, -100],
    [95, -100],
    [55, -65],
    [95, -65],
    [55, -30],
    [95, -30],
    [-10, -100],
    [ENTRADA_5V, PED.yTras + 14], // segura o cabo de 5 V logo depois da entrada
  ];
  return chapaFundo(contornoTras(), pilaresTras).subtract(
    uniao(ancoras.map(([x, y]) => rasgos(x, y))),
  );
}
export function fundoFrente() {
  let m = chapaFundo(contornoFrente(), pilaresFrente);
  // apoio da ponta fixa da célula de carga
  const yc = TIG.y;
  m = m.add(
    box(CEL.x0 + 52.5, CEL.x0 + 82.5, yc - 10, yc + 10, ZF - 0.5, CEL.z0),
  );
  // pinos dos batentes
  m = m.add(
    uniao(
      BATENTES.map(([x, y]) =>
        cyl(x, y, ZF - 0.5, zPinoBatente - ZF + 0.5, 4, 4, 32),
      ),
    ),
  );
  // parafusos da célula, por baixo: furo passante e cabeça embutida no fundo
  const furos = furosFixo.flatMap((x) => [
    furo(x, yc, PED_FUNDO - 1, CEL.z0, 5.5),
    furo(x, yc, PED_FUNDO - 1, 4, 10),
  ]);
  return m.subtract(uniao(furos));
}

/* ===================== BALANÇA ===================== */
export const celula = () =>
  box(
    CEL.x0,
    CEL.x0 + CEL.L,
    TIG.y - CEL.A / 2,
    TIG.y + CEL.A / 2,
    CEL.z0,
    CEL.z0 + CEL.A,
  );
export function espacador() {
  return box(
    CEL.x0,
    CEL.x0 + 25,
    TIG.y - CEL.A / 2,
    TIG.y + CEL.A / 2,
    CEL.z0 + CEL.A,
    PRATO.z0,
  ).subtract(uniao(furosLivre.map((x) => furo(x, TIG.y, 0, 100, 5.5))));
}
export function prato() {
  const m = cyl(
    TIG.x,
    TIG.y,
    PRATO.z0,
    PRATO.z1 - PRATO.z0,
    PRATO.r,
    PRATO.r,
    180,
  );
  const furos = [
    // rebaixo que centraliza a tigela
    cyl(
      TIG.x,
      TIG.y,
      PRATO.z1 - PRATO.rebaixo,
      5,
      M.tigela.base / 2 + 1.5,
      M.tigela.base / 2 + 1.5,
      144,
    ),
    // parafusos da ponta livre da célula, com a cabeça embutida abaixo do fundo da tigela
    ...furosLivre.flatMap((x) => [
      furo(x, TIG.y, PRATO.z0 - 1, 20, 5.5),
      furo(x, TIG.y, PRATO.z1 - PRATO.rebaixo - 3, 10, 10),
    ]),
    // batentes: parafuso M3 de cima, porca presa embaixo
    ...BATENTES.flatMap(([x, y]) => [
      furo(x, y, PRATO.z0 - 1, 20, 3.2),
      porca(x, y, PRATO.z0 - 1, 3.8),
    ]),
  ];
  return m.subtract(uniao(furos));
}
export function tigela() {
  const t = M.tigela,
    rb = t.base / 2,
    rt = t.borda / 2;
  const perfil = [
    [0, 0],
    [rb, 0],
    [rt, t.altura],
    [rt - 1.2, t.altura],
    [rb - 0.6, 1],
    [0, 1],
  ];
  return Manifold.revolve(poly(perfil), 96).translate([TIG.x, TIG.y, TIG.z]);
}

/* ===================== RAMPA DA CAPA DE BAIXO ===================== */
// rampa da capa de baixo: face de cima (dz = T·√2) e de baixo (dz = 0), no plano y-z
const zRampa = (y, dz) => CAPA.zRampa + dz + (y - CAPA.yFrenteBaixa);
const acimaDaRampa = (dz) =>
  prismaYZ(
    [
      [CAPA.yFrenteBaixa - 80, zRampa(CAPA.yFrenteBaixa - 80, dz)],
      [CAPA.yFrente + 80, zRampa(CAPA.yFrente + 80, dz)],
      [CAPA.yFrente + 80, 600],
      [CAPA.yFrenteBaixa - 80, 600],
    ],
    CAPA.x0 - 100,
    CAPA.x1 + 100,
  );
/* ===================== CAPA ===================== */
const contornoCapa = () =>
  rrect(CAPA.x0, CAPA.x1, CAPA.yTras, CAPA.yFrente, CAPA.raio);
const contornoCapaBaixa = () =>
  CrossSection.union([
    rrect(CAPA.x0, CAPA.x1, CAPA.yTras, CAPA.yFrenteBaixa, CAPA.raioBaixo),
    rrect(CAPA.x0, CAPA.x1, CAPA.yTras, CAPA.yFrenteBaixa - 20, CAPA.raio),
  ]);
const anel = (cs, a, b) => dentroDe(cs, a).subtract(dentroDe(cs, b));
// reforço por dentro da parede, de a até b para dentro, com a parte de baixo em degraus a 45°
// (assim imprime de pé, sem suporte); vai de z0 até z1
function reforcoInterno(cs, a, b, z0, z1) {
  const n = 8,
    passo = (b - a) / n;
  return uniao(
    Array.from({ length: n }, (_, k) =>
      ext(anel(cs, a, a + (k + 1) * passo), z0 - (n - 1 - k) * passo, z1),
    ),
  );
}

// a capa de baixo, sem a passagem do bico
function capaBaixoBase() {
  const O = contornoCapa(),
    OB = contornoCapaBaixa(),
    zJ = CAPA.zJunta;
  const fora = uniao([
    ext(OB, H, zJ),
    ext(O, H, zJ).intersect(acimaDaRampa(0)),
  ]);
  const dentro = uniao([
    ext(dentroDe(OB, T), H - 1, zJ + 10),
    ext(dentroDe(O, T), H - 1, zJ + 10).intersect(acimaDaRampa(T * Math.SQRT2)),
  ]);
  let m = fora.subtract(dentro);
  // aba que centraliza a capa de cima (a parte de baixo engrossa a parede por dentro)
  m = m.add(
    uniao([
      reforcoInterno(O, T - 0.5, T + M.folga + 2, zJ - 6, zJ).intersect(fora),
      ext(anel(O, T + M.folga, T + M.folga + 2), zJ - 1, zJ + CAPA.aba),
    ]),
  );
  // abas de baixo, parafusadas no tampo do pedestal
  m = m.add(
    uniao(
      CAPA.abas.map(([x, y]) => box(x - 8, x + 8, y - 8, y + 8, H, H + 4)),
    ).intersect(ext(OB, H - 1, H + 5)),
  );
  return m;
}
const furosDasAbas = () => CAPA.abas.map(([x, y]) => furo(x, y, H - 1, 7, 3.4));

/* ---------- capa de baixo com o bico redondo, numa peça só ---------- */
// plano da saída: paralelo à rampa, `avanco` mm para fora dela. A borda de baixo da saída fica em yPonta.
const BR = BICO_REDONDO;
const zBoca = zMesaG - BR.folgaMesa;
const zSaida = zRampa(BR.yPonta, 0) - BR.avanco * Math.SQRT2;
const centroSaida = [
  E[0],
  BR.yPonta + BR.saidaR / Math.SQRT2,
  zSaida + BR.saidaR / Math.SQRT2,
];
// cilindro perpendicular à rampa, centrado na saída; de `dentro` mm para dentro até `fora` mm para fora
const cilSaida = (r, dentro, fora) =>
  Manifold.cylinder(dentro + fora, r, r, 96)
    .translate([0, 0, -dentro])
    .rotate([-135, 0, 0])
    .translate(centroSaida);
// contorno da mesa sem os furos
const mesaCheia = () =>
  CrossSection.union([
    K.planoMesa(),
    circle(E[0], E[1], 20.5),
    circle(0, 0, 9),
  ]);

// o vão por dentro: da boca redonda até a saída redonda, sem canto nenhum
export function vaoDoBico() {
  return Manifold.hull([
    cyl(E[0], E[1], zBoca - 0.6, 0.6, BR.bocaR),
    cilSaida(BR.saidaR, 0.6, 0),
  ]);
}
export function capaBaixoComBico() {
  const b = BR.berco;
  // beirada que abraça o canto da mesa: o que sobra do círculo fora do contorno dela
  const beirada = circle(E[0], E[1], b.raio)
    .subtract(mesaCheia().offset(b.folga, "Round", 2, 64))
    .simplify(0.01);
  const boca = CrossSection.hull([
    circle(E[0], E[1], BR.bocaR + BR.parede),
    beirada,
  ]);
  const tubo = Manifold.hull([
    ext(boca, zBoca - 1.2, zBoca),
    cilSaida(BR.saidaR + BR.parede, 1.2, -0.3),
  ]);
  // engrosso da rampa em volta da saída, que desce até a parede da frente: imprime a 45°, sem suporte
  const d = 45 / Math.SQRT2;
  const ressalto = Manifold.hull([
    cilSaida(BR.saidaR + BR.parede + 0.5, BR.avanco + 2, 0),
    cilSaida(BR.saidaR + BR.parede + 0.5, BR.avanco + 2, 0).translate([
      0,
      -d,
      -d,
    ]),
  ]).intersect(box(-200, 200, CAPA.yFrenteBaixa - 1, 200, 0, 400));
  // mão-francesa: segura a mesa do lado da garganta
  const a = BR.apoio,
    yP = CAPA.yFrenteBaixa - 1;
  const apoio = prismaYZ(
    [
      [yP, zBoca],
      [a.yFim, zBoca],
      [a.yFim, zBoca - 3],
      [yP, zBoca - 3 - (yP - a.yFim)],
    ],
    a.x[0],
    a.x[1],
  );
  const vao = uniao([
    vaoDoBico(),
    cyl(E[0], E[1], zBoca - 0.3, 10, BR.bocaR),
    cilSaida(BR.saidaR, 0.3, 20),
  ]);
  return uniao([
    capaBaixoBase(),
    tubo,
    ressalto,
    apoio,
    ext(beirada, zBoca - 1, zBoca + b.alt),
  ]).subtract(uniao([vao, ...furosDasAbas()]));
}
// a menor inclinação do fundo do vão, em graus com a horizontal (fora a tampa da saída)
export function inclinacaoDoVao() {
  const { vertProperties: V, triVerts: T, numProp: n } = vaoDoBico().getMesh();
  let menor = 90;
  for (let i = 0; i < T.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) =>
      [0, 1, 2].map((j) => V[T[i + k] * n + j]),
    );
    const u = b.map((x, j) => x - a[j]),
      w = c.map((x, j) => x - a[j]);
    const N = [
      u[1] * w[2] - u[2] * w[1],
      u[2] * w[0] - u[0] * w[2],
      u[0] * w[1] - u[1] * w[0],
    ];
    const L = Math.hypot(...N);
    if (L < 1e-9 || N[2] / L > -0.02) continue;
    const saida =
      Math.abs(N[1] / L - Math.SQRT1_2) < 1e-3 &&
      Math.abs(N[2] / L + Math.SQRT1_2) < 1e-3;
    if (!saida) menor = Math.min(menor, Math.acos(-N[2] / L) / DEG);
  }
  return menor;
}
// na montagem, a coluna desce recuada e depois desliza para a frente, por baixo do bico (passa de 16 a 24 mm)
export const RECUO_COLUNA = 20;
// borda de baixo da saída, por onde a ração cai na tigela
export const pontaDoBicoRedondo = () => [E[0], BR.yPonta, zSaida];
// onde a mesa apoia: orelhas da coluna, boca do bico e mão-francesa
export function apoiosDaMesa() {
  const mesa = mesaCheia(),
    a = BR.apoio;
  return [
    ...K.apoiosDaColuna(),
    ...[
      circle(E[0], E[1], BR.bocaR + BR.parede),
      rect(a.x[0], a.x[1], a.yFim, CAPA.yFrenteBaixa - 1),
    ].map((cs) => cs.intersect(mesa)),
  ];
}

/* ---------- capa de cima com a garganta embutida ---------- */
// rosca do encaixe, em volta de F: `extra` = folga (rosca de dentro); entrada chanfrada no topo `zTopo`
const roscaEm = (z0, altura, extra = 0) =>
  rosca(
    TUBO.rosca.raiz,
    TUBO.rosca.prof,
    TUBO.rosca.passo,
    z0,
    altura,
    extra,
  ).translate([F[0], F[1], 0]);
const chanfroEntrada = (zTopo) =>
  Manifold.hull([
    cyl(
      F[0],
      F[1],
      zTopo - TUBO.rosca.prof - 1.5,
      0.01,
      TUBO.rLiso,
      TUBO.rLiso,
      144,
    ),
    cyl(
      F[0],
      F[1],
      zTopo,
      1,
      TUBO.rCrista + TUBO.rosca.prof + 1.5,
      TUBO.rCrista + TUBO.rosca.prof + 1.5,
      144,
    ),
  ]);
// encaixe com rosca de dentro, de `zFundo` até `zTopo` (o sólido que se tira da peça)
const vaoDoEncaixe = (zFundo, zTopo) =>
  uniao([
    roscaEm(zFundo - 0.5, zTopo - zFundo + 1.5, TUBO.rosca.folga),
    chanfroEntrada(zTopo),
  ]);
export function capaCimaComGarganta() {
  const O = contornoCapa(),
    g = GARGANTA,
    k = K.abreCone,
    dh = g.parede * Math.sqrt(1 + k * k),
    zT = CAPA.zTopo,
    rc = TUBO.rLiso,
    rEnc =
      TUBO.rosca.raiz + TUBO.rosca.prof + TUBO.rosca.folga + g.paredeEncaixe;
  const casca = ext(O, CAPA.zJunta, zT).subtract(
    ext(dentroDe(O, T), CAPA.zJunta - 1, zT - 4),
  );
  // o funil, de perfil (raio, altura), com a borda de faca embaixo, como a garganta do kit
  const perfil = [
    [g.rBoca, g.zBoca],
    [g.rBoca + P.garganta.faca, g.zBoca],
    [g.rBoca + dh + 4 * k, g.zBoca + 4],
    [rc + dh, g.zCone + 4],
    [rc + dh, g.zEncaixe],
    [rEnc, g.zEncaixe],
    [rEnc, zT - 1],
    [rc, zT - 1],
    [rc, g.zCone],
  ];
  const funil = Manifold.revolve(poly(perfil), 180).translate([F[0], F[1], 0]);
  // o tampo da capa é aberto em cima do funil; a rosca abre o encaixe
  return uniao([casca, funil]).subtract(
    uniao([
      cyl(F[0], F[1], zT - 6, 8, rc - 1, rc - 1, 180),
      vaoDoEncaixe(g.zEncaixe, zT),
    ]),
  );
}

/* ---------- tubo do reservatório ---------- */
// um tubo montado com o ombro em `zBase`: pescoço com rosca embaixo, encaixe com rosca em cima
export function tubo(zBase) {
  const t = TUBO,
    r = t.rosca,
    zTopo = zBase + t.corpo;
  const pescoco = roscaEm(zBase - t.pescoco, t.pescoco + 1).intersect(
    Manifold.hull([
      cyl(F[0], F[1], zBase - t.pescoco, 0.01, r.raiz - 0.5, r.raiz - 0.5, 144),
      cyl(
        F[0],
        F[1],
        zBase - t.pescoco + r.prof + 1,
        t.pescoco,
        r.raiz + r.prof + 1,
        r.raiz + r.prof + 1,
        144,
      ),
    ]),
  );
  const corpo = cyl(F[0], F[1], zBase, t.corpo, t.rFora, t.rFora, 180);
  // por dentro, de baixo para cima: o pescoço, um cone a 45° até o corpo, o corpo e outro cone até o encaixe de cima
  const rP = t.rPescoco,
    rI = t.rInterno,
    rL = t.rLiso,
    zE = zTopo - GARGANTA.encaixe;
  const perfil = [
    [0, zBase - t.pescoco - 1],
    [rP, zBase - t.pescoco - 1],
    [rP, zBase],
    [rI, zBase + (rI - rP)],
    [rI, zE - (rI - rL)],
    [rL, zE],
    [rL, zTopo + 1],
    [0, zTopo + 1],
  ];
  const vao = uniao([
    Manifold.revolve(poly(perfil), 180).translate([F[0], F[1], 0]),
    vaoDoEncaixe(zE, zTopo),
  ]);
  return uniao([pescoco, corpo]).subtract(vao);
}
// posição de impressão do tubo: de cabeça para baixo (o ombro fica para cima e não pede suporte)
export const tuboParaImprimir = () => tubo(TUBO.zBase[0]);

/* ===================== COLUNA DA TAMPA ===================== */
const contornoEsp = () => rrect(ESP.x0, ESP.x1, ESP.yTras, ESP.yFrente, ESP.r);
const tuboEsp = (z0, z1) =>
  ext(contornoEsp(), z0, z1).subtract(
    ext(dentroDe(contornoEsp(), T), z0 - 1, z1 + 1),
  );
// língua que encaixa dentro do pedaço de cima (a parte de baixo engrossa a parede por dentro)
const linguaEsp = (z) => {
  const O = contornoEsp();
  return uniao([
    reforcoInterno(O, T - 0.5, T + M.folga + 2, z - 8, z),
    ext(anel(O, T + M.folga, T + M.folga + 2), z - 1, z + ESP.lingua),
  ]);
};
// parafuso de cada junta: M3 atravessa o pedaço de cima e entra na língua do de baixo, pelas costas
const juntaPassante = (z) => cylY(F[0], ESP.yTras - 1, z + 7.5, T + 2, 1.7, 24);
const juntaGuia = (z) =>
  cylY(F[0], ESP.yTras - 1, z + 7.5, T + M.folga + 5, 1.3, 24);

export function espinha1() {
  const [j1] = ESP.juntas;
  let m = tuboEsp(H, j1).add(linguaEsp(j1));
  // flange parafusada no tampo do pedestal, com reforços
  m = m.add(
    box(
      ESP.x0 - 10,
      ESP.x1 + 10,
      ESP.yTras - 1.5,
      ESP.yFrente,
      H,
      H + 4,
    ).subtract(ext(dentroDe(contornoEsp(), T), H - 1, H + 5)),
  );
  const yMeio = (ESP.yFrente + ESP.yTras) / 2;
  for (const [xa, s] of [
    [ESP.x0, -1],
    [ESP.x1, 1],
  ])
    m = m.add(
      gusset(
        [
          [xa - s * 0.5, H + 3.5],
          [xa + s * 9, H + 3.5],
          [xa - s * 0.5, H + 14],
        ],
        yMeio - 1.5,
        3,
      ),
    );
  m = m.add(
    prismaYZ(
      [
        [ESP.yTras + 0.5, H + 3.5],
        [ESP.yTras - 1.5, H + 3.5],
        [ESP.yTras + 0.5, H + 12],
      ],
      F[0] - 1.5,
      F[0] + 1.5,
    ),
  );
  return m.subtract(
    uniao([
      ...ESP_PARAF.map(([x, y]) => furo(x, y, H - 1, 6, 3.4)),
      juntaGuia(j1),
    ]),
  );
}

export function espinha2() {
  const [j1, j2] = ESP.juntas;
  return tuboEsp(j1, j2)
    .add(linguaEsp(j2))
    .subtract(uniao([juntaPassante(j1), juntaGuia(j2)]));
}

export function espinha3() {
  const [, j2] = ESP.juntas,
    top = ESP.topo,
    [ye, ze] = TAMPA.eixo,
    xc = F[0];
  let m = tuboEsp(j2, top);
  // tampa de cima, com um "V" por dentro para imprimir sem suporte
  const yi0 = ESP.yTras + T - 0.5,
    yi1 = ESP.yFrente - T + 0.5;
  m = m.add(ext(contornoEsp(), top - 2.5, top));
  m = m.add(
    prismaYZ(
      [
        [yi0, top - 1.5],
        [yi1, top - 1.5],
        [(yi0 + yi1) / 2, top - 1.5 - (yi1 - yi0) / 2],
      ],
      ESP.x0 + T - 0.5,
      ESP.x1 - T + 0.5,
    ),
  );
  // dobradiça: um nó no meio, preso na frente; embaixo dele, rampa a 45° para imprimir sem suporte
  const no = CrossSection.hull([
    circle(ye, ze, 5, 48),
    rect(ESP.yFrente - 1, ESP.yFrente, ze - 12, ze),
  ]);
  m = m.add(extrudarYZ(no, xc - 5.5, xc + 5.5));
  // reforço por dentro das paredes dos lados, para os parafusos da cantoneira
  for (const s of [1, -1]) {
    const xp = s > 0 ? ESP.x1 - T + 0.5 : ESP.x0 + T - 0.5,
      xi = xp - s * 5;
    m = m.add(
      gusset(
        [
          [xp, top - 66],
          [xp, top - 15],
          [xi, top - 15],
          [xi, top - 60],
        ],
        ESP.yTras + T - 0.5,
        22,
      ),
    );
  }
  const furos = [
    juntaPassante(j2),
    cylX(xc - 20, ye, ze, 40, 1.7, 24), // pino da dobradiça: parafuso M3
    cylY(xc, ESP.yFrente - T - 1, ze - 20, T + 2, 4, 32), // passagem do cabo do sensor
    // furos-guia da cantoneira, nos dois lados
    ...[1, -1].flatMap((s) =>
      [25, 45].map((dz) =>
        cylX(
          s > 0 ? ESP.x1 - 9 : ESP.x0 - 1,
          ESP.yTras + 10,
          top - dz,
          10,
          1.4,
          24,
        ),
      ),
    ),
  ];
  return m.subtract(uniao(furos));
}

/* ===================== TAMPA ===================== */
export function tampa() {
  const [ye, ze] = TAMPA.eixo,
    zb = TAMPA.zBase,
    zt = TAMPA.zTopo,
    xc = F[0],
    R = TAMPA.raio,
    e = TAMPA.encaixe,
    rEnc = TUBO.rCrista - e.folga;
  const plano = CrossSection.union([
    circle(xc, F[1], R, 144),
    rect(xc - 16, xc + 16, ye, F[1] - R + 10),
    rrect(xc - 15, xc + 15, F[1] + R - 6, F[1] + R + 8, 4), // puxador
  ]).subtract(rect(xc - 6, xc + 6, ye - 6, ye + 5.5)); // vão do nó da coluna
  let m = ext(plano, zb, zt);
  // nós da dobradiça, um de cada lado do nó da coluna, todos abaixo do topo da tampa
  m = m.add(
    uniao([cylX(xc + 6, ye, ze, 7, 5, 48), cylX(xc - 13, ye, ze, 7, 5, 48)]),
  );
  // anel que entra no encaixe do tubo de cima e centraliza a tampa, com a borda de baixo chanfrada
  m = m.add(
    Manifold.hull([
      cyl(xc, F[1], zb - e.alt, 0.01, rEnc - 1, rEnc - 1, 144),
      cyl(xc, F[1], zb - e.alt + 1, e.alt - 0.5, rEnc, rEnc, 144),
    ]).subtract(
      cyl(xc, F[1], zb - e.alt - 1, e.alt + 2, rEnc - 2.5, rEnc - 2.5, 144),
    ),
  );
  const furos = [
    cylX(xc - 20, ye, ze, 40, 1.7, 24),
    // alojamento do sensor de nível, olhando para dentro do tubo
    box(xc - 11, xc + 11, F[1] - 14, F[1] + 14, zb - 1, zb + 3),
    // canaleta do cabo até a dobradiça (corta também o anel)
    box(xc - 2.5, xc + 2.5, ye + 6, F[1] - 13, zb - e.alt - 1, zb + 3),
  ];
  return m.subtract(uniao(furos));
}
// a tampa aberta num ângulo (0 = fechada)
export const tampaAberta = (graus) => {
  const [ye, ze] = TAMPA.eixo;
  return tampa()
    .translate([0, -ye, -ze])
    .rotate([graus, 0, 0])
    .translate([0, ye, ze]);
};

/* ===================== MONTAGEM ===================== */
export function montagemCompleta() {
  const kit = K.montagem();
  const sobe = (m) => m.translate([0, 0, H]);
  return {
    coluna: sobe(kit.coluna),
    mesa: sobe(kit.mesa),
    cubo: sobe(kit.cubo),
    servo: sobe(kit.servo),
    varredura: sobe(kit.varredura),
    pedestalTras: pedestalTras(),
    pedestalFrente: pedestalFrente(),
    fundoTras: fundoTras(),
    fundoFrente: fundoFrente(),
    celula: celula(),
    espacador: espacador(),
    prato: prato(),
    tigela: tigela(),
    capaBaixo: capaBaixoComBico(),
    capaCima: capaCimaComGarganta(),
    tubo1: tubo(TUBO.zBase[0]),
    tubo2: tubo(TUBO.zBase[1]),
    espinha1: espinha1(),
    espinha2: espinha2(),
    espinha3: espinha3(),
    tampa: tampa(),
  };
}

// pontos de parafuso e de furo, para o manual de montagem desenhar cada parafuso no lugar
export const PONTOS = {
  ZF,
  BATENTES,
  furosLivre,
  furosFixo,
  pilaresTras,
  pilaresFrente,
  ESP_PARAF,
  FURO_SERVO,
  FURO_SENSOR,
  ENTRADA_5V,
};
