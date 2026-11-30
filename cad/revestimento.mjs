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
  rrect,
  sombra,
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

export const TAMPA = { esp: 6, raio: M.garrafaD / 2 + 4.5, junta: 5 };
TAMPA.zBase = H + K.zBordaGarrafa + 0.5;
TAMPA.zTopo = TAMPA.zBase + TAMPA.esp;
TAMPA.eixo = [ESP.yFrente + 6, TAMPA.zTopo]; // dobradiça: eixo ao longo de x, na altura de cima da tampa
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

// bico: caixa embaixo do furo de saída da mesa, com fundo inclinado para a frente
export const BICO = {
  alfa: 39, // a ração escorre no PETG acima de ~35°
  meia: P.mesa.furoSaidaR + 1.5, // meia-largura por dentro
  parede: 2,
  fresta: 2, // fica 2 mm abaixo da mesa: a mesa sai sem esbarrar e a ração não passa
  topoFundo: -4.2,
  saida: 16, // abertura na frente, por onde a ração sai
  orelha: { u: [10, 17], larg: 6 },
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

/* ===================== BICO ===================== */
// coordenadas do bico: origem no centro do furo de saída, embaixo da mesa; u para a frente, w para o lado
const bicoParaMontagem = (m) => m.translate([E[0], E[1], zMesaG]);
const zf = (u) => BICO.topoFundo - (u + BICO.meia) * Math.tan(BICO.alfa * DEG); // face de cima do fundo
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
export function bico() {
  const b = BICO,
    t = b.parede,
    m = b.meia,
    e = t / Math.cos(b.alfa * DEG),
    topo = -b.fresta;
  const fora = prismaYZ(
    [
      [-m - t, topo],
      [m + t, topo],
      [m + t, zf(m + t) - e],
      [-m - t, zf(-m - t) - e],
    ],
    -m - t,
    m + t,
  );
  const dentro = prismaYZ(
    [
      [-m, topo + 5],
      [m + 10, topo + 5],
      [m + 10, zf(m + 10)],
      [-m, zf(-m)],
    ],
    -m,
    m,
  );
  let peca = fora
    .subtract(dentro)
    .add(box(-m - t, m + t, m - 0.5, m + t, zf(m) + b.saida, topo)); // parede da frente, com a saída embaixo
  peca = bicoParaMontagem(peca);
  // orelhas: apoiam na rampa da capa, dos dois lados do rasgo
  const orelhas = uniao(
    [1, -1].map((s) => {
      const w =
        s > 0
          ? [m + t - 0.5, m + t + b.orelha.larg]
          : [-m - t - b.orelha.larg, -m - t + 0.5];
      return bicoParaMontagem(
        box(w[0], w[1], b.orelha.u[0], b.orelha.u[1], -80, -14),
      );
    }),
  ).intersect(acimaDaRampa(T * Math.SQRT2 + 0.2));
  return peca.add(orelhas);
}
// posição de impressão do bico: fundo deitado na mesa da impressora
export const bicoParaImprimir = () =>
  bico().translate([-E[0], -E[1], -zMesaG]).rotate([BICO.alfa, 0, 0]);
// ponto onde a ração sai do bico (borda da frente do fundo)
export const pontaDoBico = () => [
  E[0],
  E[1] + BICO.meia + BICO.parede,
  zMesaG + zf(BICO.meia + BICO.parede),
];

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

export function capaBaixo() {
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
  // rasgo do bico: a sombra da parte do bico que passa abaixo da rampa, com 1 mm de folga
  const abaixo = bico().subtract(acimaDaRampa(T * Math.SQRT2));
  const rasgo = Manifold.extrude(sombra(abaixo).offset(1, "Round", 2, 32), 400);
  return m.subtract(
    uniao([rasgo, ...CAPA.abas.map(([x, y]) => furo(x, y, H - 1, 7, 3.4))]),
  );
}

export function capaCima() {
  const O = contornoCapa();
  return ext(O, CAPA.zJunta, CAPA.zTopo)
    .subtract(ext(dentroDe(O, T), CAPA.zJunta - 1, CAPA.zTopo - 4))
    .subtract(
      cyl(F[0], F[1], CAPA.zTopo - 10, 20, CAPA.furoTopo, CAPA.furoTopo, 180),
    );
}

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
  const [ye, zt] = TAMPA.eixo,
    zb = TAMPA.zBase,
    xc = F[0],
    R = TAMPA.raio;
  const plano = CrossSection.union([
    circle(xc, F[1], R, 144),
    rect(xc - 16, xc + 16, ye - 5, F[1] - R + 10),
    rrect(xc - 15, xc + 15, F[1] + R - 6, F[1] + R + 8, 4), // puxador
  ]).subtract(rect(xc - 6, xc + 6, ye - 6, ye + 5.5)); // vão do nó da coluna
  let m = ext(plano, zb, zt);
  // nós da dobradiça, um de cada lado do nó da coluna
  m = m.add(
    uniao([cylX(xc + 6, ye, zt, 7, 5, 48), cylX(xc - 13, ye, zt, 7, 5, 48)]),
  );
  const furos = [
    cylX(xc - 20, ye, zt, 40, 1.7, 24),
    // alojamento do sensor de nível, olhando para dentro da garrafa
    box(xc - 11, xc + 11, F[1] - 14, F[1] + 14, zb - 1, zb + 3),
    // canaleta do cabo até a dobradiça
    box(xc - 2.5, xc + 2.5, ye + 6, F[1] - 13, zb - 1, zb + 3),
  ];
  return m.subtract(uniao(furos));
}
// a tampa aberta num ângulo (0 = fechada)
export const tampaAberta = (graus) => {
  const [ye, zt] = TAMPA.eixo;
  return tampa()
    .translate([0, -ye, -zt])
    .rotate([graus, 0, 0])
    .translate([0, ye, zt]);
};

/* ===================== MONTAGEM ===================== */
export function montagemCompleta() {
  const kit = K.montagem();
  const sobe = (m) => m.translate([0, 0, H]);
  return {
    coluna: sobe(kit.coluna),
    mesa: sobe(kit.mesa),
    cubo: sobe(kit.cubo),
    garganta: sobe(kit.garganta),
    servo: sobe(kit.servo),
    garrafa: sobe(kit.garrafa),
    varredura: sobe(kit.varredura),
    pedestalTras: pedestalTras(),
    pedestalFrente: pedestalFrente(),
    fundoTras: fundoTras(),
    fundoFrente: fundoFrente(),
    celula: celula(),
    espacador: espacador(),
    prato: prato(),
    tigela: tigela(),
    bico: bico(),
    capaBaixo: capaBaixo(),
    capaCima: capaCima(),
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
