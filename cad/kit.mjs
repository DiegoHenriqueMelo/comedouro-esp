// Kit de teste do M4: o mecanismo do dispenser de garrafa.
// Coordenadas da montagem: z = 0 é a tábua (no aparelho final, o tampo do pedestal); x vai da coluna para a
// garganta; y positivo é a frente, onde fica a tigela. O eixo do servo está em x = y = 0.
// A parte da dose (bolso, giro, leque, furo de saída, cone da garganta) é a do modelo 3D e da análise de
// elementos finitos (seção 5.2 do plano). A estrutura (coluna, trilhos, aba da garganta) foi redesenhada e
// é diferente do modelo: a coluna fica ao lado do servo, não atrás.
import {
  box,
  CrossSection,
  centroDeMassa,
  circle,
  closing,
  cyl,
  DEG,
  fan,
  gusset,
  hex,
  Manifold,
  margemNoApoio,
  opening,
  poly,
  rect,
  SEGS,
  slot,
} from "./base.mjs";
import { MEDIDAS as M } from "./medidas.mjs";

export const P = {
  raioBolso: 18,
  distBolso: 48,
  giro: 60, // bolso de Ø 36 a 48 mm do eixo; 60° até o furo de saída
  raioLeque: 70,
  leque: [-95, 35],
  raioCubo: 14,
  concord: 5,
  arredonda: 2,
  chanfroBolso: 0.6,
  sext: 12, // sextavado do cubo, entre faces
  corteSext: 1.5, // canto cortado do sextavado: a comporta só entra numa posição
  cubo: { raio: 15, esp: 5, rebaixo: 1.2, furo: 6.5, encaixe: 8 },
  mesa: {
    esp: 4,
    raioCubo: 16,
    leque: [-30, 90],
    furoSaidaR: 19,
    braco: 16,
    pinoAlt: 3.5, // pinos curtos: não passam do apoio da coluna e não batem nos reforços embaixo dele
  },
  folgaMesa: 1,
  folgaGarganta: 1,
  garganta: {
    corte: M.corteGarganta, // ponta cortada: a boca fica mais larga, e continua a 1 mm da comporta
    parede: 2.5,
    cone: 48,
    colar: 25,
    aba: 8,
    abaEsp: 3,
    faca: 0.8,
    pino: 2,
    pinoAlt: 6,
  },
  servo: {
    L: 40.7,
    W: 19.7,
    H: 37,
    eixoDaPonta: 10,
    abaDoFundo: 26.6,
    abaL: 54.5,
    abaEsp: 2.5,
    furosL: 49.5,
    furosW: 10,
    furoD: 4.5,
  },
  coluna: {
    x: -40,
    esp: 6,
    meiaLarg: 20,
    nervura: [-15, 17, 3],
    prateleiraTopo: 62, // a coluna fica com 168 mm e cabe na mesa de 180 com sobra
    prateleiraEsp: 4,
    meiaLargPrat: 17,
    vaoApoio: 9.5, // o apoio da mesa é aberto no meio, para a chave alcançar os parafusos de trás do servo
    pinosMesa: [
      [-30, 13],
      [-30, -13],
    ],
    trilhoLarg: 8,
    trilhoAlt: 25,
    pe: 35,
    peMeiaLarg: 35,
    // furos do pé fora da sombra da prateleira e do apoio: a chave de fenda desce reta
    peFuros: [
      [25, 0],
      [-30, 28],
      [-30, -28],
    ],
  },
  furoPino: 4 + 2 * M.folga, // furo dos pinos de Ø 4 (garganta e mesa), com a folga
};
const S = P.servo,
  C = P.coluna,
  G = P.garganta;

/* ---------- pontos da montagem ---------- */
export const F = [P.distBolso, 0]; // garganta (encher)
export const E = [
  P.distBolso * Math.cos(P.giro * DEG),
  P.distBolso * Math.sin(P.giro * DEG),
]; // furo de saída (servir)
export const Zs = C.prateleiraTopo + (S.H - S.abaDoFundo); // tampa da caixa do servo
export const zCubo = Zs + M.discoServoTopo - P.cubo.rebaixo; // o disco do servo entra no rebaixo do cubo
export const zMesa = zCubo + P.cubo.esp + P.folgaMesa;
export const zMesaTopo = zMesa + P.mesa.esp;
export const tMin = Math.min(...M.espessuras);
export const zGarganta = zMesaTopo + tMin + P.folgaGarganta; // boca da garganta, com a comporta mais fina
export const hGarganta = G.cone + G.colar;
export const zAba = zGarganta + hGarganta - G.abaEsp; // a aba da garganta apoia nos trilhos
export const rColar = M.garrafaD / 2 + 1.5;
export const rColarFora = rColar + G.parede;
export const rAba = rColarFora + G.aba;
export const yTrilho = [rColarFora + 1, rColarFora + 1 + C.trilhoLarg];
export const yPino = (yTrilho[0] + yTrilho[1]) / 2;
export const anguloCone = Math.atan2(G.cone, rColar - P.raioBolso) / DEG;
// a ponta cortada: o cone fica mais curto e a boca, mais larga, com a mesma inclinação
export const abreCone = (rColar - P.raioBolso) / G.cone; // quanto o raio cresce por mm de altura
export const rBocaGarganta = P.raioBolso + G.corte * abreCone;
export const altCone = G.cone - G.corte;
export const zGarrafa = zGarganta + altCone + 1; // onde o corpo da garrafa começa
export const zBordaGarrafa = zGarrafa + M.garrafaCorpo;

// Sextavado com o canto que aponta para o bolso cortado: a comporta só entra numa posição.
// Com o sextavado inteiro ela entraria em 6, e na errada o leque bate na coluna no meio do giro.
export function sextChave(f) {
  const xCorte = P.sext / Math.sqrt(3) - P.corteSext + f;
  return hex(P.sext + 2 * f).subtract(
    CrossSection.square([20, 40]).translate([xCorte, -20]),
  );
}

/* ---------- comporta (uma por espessura) ---------- */
export function planoComporta() {
  let s = CrossSection.union([
    fan(P.raioLeque, P.leque[0], P.leque[1]),
    circle(0, 0, P.raioCubo),
  ]);
  s = opening(closing(s, P.concord), P.arredonda);
  return s.subtract(
    CrossSection.union([circle(F[0], F[1], P.raioBolso), sextChave(M.folga)]),
  );
}
export function comporta(t) {
  const c = P.chanfroBolso; // cone a 45° que começa dentro do furo e corta a borda de cima do bolso
  return Manifold.extrude(planoComporta(), t).subtract(
    cyl(
      F[0],
      F[1],
      t - c - 1,
      c + 1.5,
      P.raioBolso - 1,
      P.raioBolso + c + 0.5,
      90,
    ),
  );
}

/* ---------- cubo: liga o disco do servo ao sextavado da comporta ---------- */
export function cubo() {
  const hSext = zMesaTopo + P.cubo.encaixe - (zCubo + P.cubo.esp);
  return cyl(0, 0, 0, P.cubo.esp, P.cubo.raio)
    .add(
      Manifold.extrude(sextChave(0), hSext + 1).translate([
        0,
        0,
        P.cubo.esp - 1,
      ]),
    )
    .subtract(cyl(0, 0, -0.01, P.cubo.rebaixo + 0.01, M.discoServoD / 2 + 0.2))
    .subtract(cyl(0, 0, -1, 100, P.cubo.furo / 2, P.cubo.furo / 2, 48));
}

/* ---------- mesa: prato fixo com o furo de saída e dois pinos ---------- */
export function planoMesa() {
  let s = CrossSection.union([
    fan(P.raioLeque, P.mesa.leque[0], P.mesa.leque[1]),
    circle(0, 0, P.mesa.raioCubo),
    CrossSection.square([-(C.x + 0.5), 2 * P.mesa.braco]).translate([
      C.x + 0.5,
      -P.mesa.braco,
    ]),
  ]);
  s = opening(closing(s, P.concord), P.arredonda);
  s = s.subtract(circle(0, 0, P.sext / Math.sqrt(3) + 0.9));
  return s.subtract(circle(E[0], E[1], P.mesa.furoSaidaR));
}
export function mesa() {
  let m = Manifold.extrude(planoMesa(), P.mesa.esp);
  const hp = P.mesa.pinoAlt;
  for (const [x, y] of C.pinosMesa)
    m = m.add(cyl(x, y, -hp, hp + 1, G.pino, G.pino, 32));
  return m;
}

/* ---------- garganta: funil da garrafa até o bolso, com aba e dois pinos ---------- */
export function garganta() {
  const k = abreCone,
    r0 = rBocaGarganta,
    dh = G.parede * Math.sqrt(1 + k * k),
    zm = (rColarFora - r0 - dh) / k;
  const pts = [
    [r0, 0],
    [r0 + G.faca, 0],
    [r0 + dh + 4 * k, 4],
    [rColarFora, zm],
    [rColarFora, hGarganta - G.abaEsp],
    [rAba, hGarganta - G.abaEsp],
    [rAba, hGarganta],
    [rColar, hGarganta],
    [rColar, altCone],
  ];
  let m = Manifold.revolve(poly(pts), SEGS);
  for (const s of [1, -1])
    m = m.add(
      cyl(
        0,
        s * yPino,
        hGarganta - G.abaEsp - G.pinoAlt,
        G.pinoAlt + 1,
        G.pino,
        G.pino,
        32,
      ),
    );
  return m;
}

/* ---------- coluna: espinha com nervuras, pé, prateleira do servo, apoio da mesa e trilhos da garganta ---------- */
export function coluna() {
  const x0 = C.x - C.esp,
    x1 = C.x,
    top = zAba,
    pz = C.prateleiraTopo,
    xs = [-(S.L - S.eixoDaPonta), S.eixoDaPonta],
    xc = (xs[0] + xs[1]) / 2;
  let m = box(x0, x1, -C.meiaLarg, C.meiaLarg, 0, top); // espinha
  m = m.add(box(x0, x1, -yTrilho[1], yTrilho[1], top - 36, top)); // alargamento em cima, para os trilhos
  for (const s of [1, -1])
    m = m.add(
      box(
        x1,
        C.nervura[0],
        s > 0 ? C.nervura[1] : -C.nervura[1] - C.nervura[2],
        s > 0 ? C.nervura[1] + C.nervura[2] : -C.nervura[1],
        0,
        top,
      ),
    );
  // pé, para parafusar numa tábua (no M9, no pedestal)
  let pe = box(x0, C.pe, -C.peMeiaLarg, C.peMeiaLarg, 0, 5);
  for (const [x, y] of C.peFuros)
    pe = pe.subtract(cyl(x, y, -1, 7, 2.25, 2.25, 32));
  m = m.add(pe);
  // prateleira do servo: o servo entra por cima e as abas apoiam nela
  const prat = Manifold.extrude(
    CrossSection.square([20 - x1, 2 * C.meiaLargPrat])
      .translate([x1, -C.meiaLargPrat])
      .subtract(
        CrossSection.square([xs[1] - xs[0] + 0.7, S.W + 0.7]).translate([
          xs[0] - 0.35,
          -(S.W + 0.7) / 2,
        ]),
      )
      .subtract(
        CrossSection.union(
          [
            [-1, 1],
            [1, 1],
            [-1, -1],
            [1, -1],
          ].map(([a, b]) =>
            slot(xc + (a * S.furosL) / 2, (b * S.furosW) / 2, S.furoD / 2, 1.5),
          ),
        ),
      ),
    C.prateleiraEsp,
  ).translate([0, 0, pz - C.prateleiraEsp]);
  m = m.add(prat);
  // apoio da mesa: duas orelhas presas na espinha e nas nervuras, com os furos dos pinos
  for (const s of [1, -1]) {
    const fim = C.meiaLarg - 0.5; // termina dentro da nervura, sem face encostando na face dela
    const ys = s > 0 ? [C.vaoApoio, fim] : [-fim, -C.vaoApoio];
    m = m.add(box(x1 - 1, -18, ys[0], ys[1], zMesa - 4, zMesa));
  }
  for (const [x, y] of C.pinosMesa)
    m = m.subtract(
      cyl(x, y, zMesa - 4.5, 5.5, P.furoPino / 2, P.furoPino / 2, 32),
    );
  // reforços embaixo da prateleira e do apoio da mesa (entram 0,5 mm na peça de cima, sem face com face)
  for (const y0 of [13.5, -16.5]) {
    m = m.add(
      gusset(
        [
          [x1, pz - 3.5],
          [x1 + 25, pz - 3.5],
          [x1, pz - 29],
        ],
        y0,
        3,
      ),
    );
    m = m.add(
      gusset(
        [
          [x1, zMesa - 3.5],
          [x1 + 16, zMesa - 3.5],
          [x1, zMesa - 20],
        ],
        y0,
        3,
      ),
    );
  }
  // trilhos onde a aba da garganta apoia, com os furos dos pinos
  for (const s of [1, -1]) {
    let tr = box(
      x1,
      F[0] + 22,
      s > 0 ? yTrilho[0] : -yTrilho[1],
      s > 0 ? yTrilho[1] : -yTrilho[0],
      top - C.trilhoAlt,
      top,
    );
    tr = tr.subtract(
      cyl(
        F[0],
        s * yPino,
        top - C.trilhoAlt - 1,
        C.trilhoAlt + 2,
        P.furoPino / 2,
        P.furoPino / 2,
        32,
      ),
    );
    m = m.add(tr);
  }
  return m;
}

/* ---------- calço de 2 mm, para usar a comporta de 12 mm ---------- */
export function calco() {
  let m = null;
  for (const s of [1, -1]) {
    const pad = box(
      F[0] - 8,
      F[0] + 8,
      -C.trilhoLarg / 2,
      C.trilhoLarg / 2,
      0,
      2,
    )
      .subtract(cyl(F[0], 0, -1, 4, P.furoPino / 2, P.furoPino / 2, 32))
      .translate([0, s * 9, 0]);
    m = m ? m.add(pad) : pad;
  }
  return m.translate([-F[0], 0, 0]);
}

/* ---------- cupom de encaixe: imprima primeiro e ajuste a folga ---------- */
export function cupom() {
  let m = box(0, 70, 0, 40, 0, 5);
  [0.1, 0.2, 0.3].forEach((f, i) => {
    const x = 12 + i * 23;
    m = m.subtract(
      Manifold.extrude(hex(P.sext + 2 * f), 7).translate([x, 12, -1]),
    );
    m = m.subtract(cyl(x, 30, -1, 7, 2 + f, 2 + f, 32));
    for (let k = 0; k <= i; k++)
      m = m.subtract(box(x - 4 + k * 3, x - 3 + k * 3, 38, 41, 3, 6)); // 1, 2 ou 3 marcas = folga 0,1 / 0,2 / 0,3
  });
  return m;
}
export function cupomMacho() {
  return box(0, 32, 0, 16, 0, 3)
    .add(Manifold.extrude(hex(P.sext), 8).translate([9, 8, 3]))
    .add(cyl(25, 8, 3, 8, 2, 2, 32));
}

/* ---------- servo e garrafa, só para conferir a montagem ---------- */
export function servo() {
  const xs = [-(S.L - S.eixoDaPonta), S.eixoDaPonta],
    xc = (xs[0] + xs[1]) / 2;
  return box(xs[0], xs[1], -S.W / 2, S.W / 2, Zs - S.H, Zs)
    .add(
      box(
        xc - S.abaL / 2,
        xc + S.abaL / 2,
        -S.W / 2,
        S.W / 2,
        C.prateleiraTopo,
        C.prateleiraTopo + S.abaEsp,
      ),
    )
    .add(cyl(0, 0, Zs, M.discoServoTopo - 2.5, 6))
    .add(cyl(0, 0, Zs + M.discoServoTopo - 2.5, 2.5, M.discoServoD / 2));
}
export const garrafa = () =>
  cyl(F[0], F[1], zGarrafa, M.garrafaCorpo, M.garrafaD / 2);

// comporta (a mais fina) num ângulo de giro, na posição de montagem
export const comportaEm = (a) =>
  comporta(tMin).rotate([0, 0, a]).translate([0, 0, zMesaTopo]);

// equilíbrio da mesa com a comporta em cima: a pior margem, em mm, entre 0° e 60° e com até 300 g de ração na boca
export function equilibrioDaMesa(apoios) {
  const me = centroDeMassa(mesa());
  const margens = [];
  for (const t of M.espessuras)
    for (let a = 0; a <= P.giro; a += 10) {
      const co = centroDeMassa(comporta(t).rotate([0, 0, a]));
      for (const gramas of [0, 100, 300]) {
        const tudo = [
          me,
          co,
          { x: F[0], y: F[1], vol: (gramas * 1000) / 1.27 },
        ];
        const v = tudo.reduce((s, c) => s + c.vol, 0);
        const x = tudo.reduce((s, c) => s + c.x * c.vol, 0) / v,
          y = tudo.reduce((s, c) => s + c.y * c.vol, 0) / v;
        margens.push(margemNoApoio([x, y], apoios));
      }
    }
  return Math.min(...margens);
}
// as duas orelhas da coluna, onde a mesa apoia
export const apoiosDaColuna = () =>
  [
    rect(C.x, -18, C.vaoApoio, C.meiaLarg - 0.5),
    rect(C.x, -18, -C.meiaLarg + 0.5, -C.vaoApoio),
  ].map((cs) => cs.intersect(planoMesa()));

/* ---------- o mecanismo montado ---------- */
export function montagem() {
  let varredura = comportaEm(0);
  for (let a = 5; a <= P.giro; a += 5) varredura = varredura.add(comportaEm(a));
  return {
    coluna: coluna(),
    mesa: mesa().translate([0, 0, zMesa]),
    cubo: cubo().translate([0, 0, zCubo]),
    garganta: garganta().translate([F[0], F[1], zGarganta]),
    servo: servo(),
    garrafa: garrafa(),
    comporta: comportaEm(0),
    varredura, // a comporta em todas as posições de 0° a 60°
  };
}
