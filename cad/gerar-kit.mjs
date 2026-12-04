// Kit de teste do M4: gera os STLs do mecanismo, já deitados na posição de impressão, e confere a montagem.
// Uso, dentro de cad/:  pnpm install  e depois  pnpm stl:kit  (ou pnpm stl, que gera o kit e o revestimento)
// As medidas que você confere ficam em medidas.mjs; o desenho, em kit.mjs.
import {
  cabecalhoArquivos,
  circle,
  conferirPares,
  cyl,
  linha,
  noPrato,
  salvar,
} from "./base.mjs";
import {
  anguloCone,
  apoiosDaColuna,
  calco,
  coluna,
  comporta,
  cubo,
  cupom,
  cupomMacho,
  E,
  equilibrioDaMesa,
  F,
  garganta,
  mesa,
  montagem,
  P,
  planoComporta,
  planoMesa,
  rBocaGarganta,
  sextChave,
  zGarganta,
  zMesa,
} from "./kit.mjs";
import { MEDIDAS as M } from "./medidas.mjs";

const S = P.servo,
  C = P.coluna;
const peca = montagem();

console.log(
  "\nConferência da montagem (volume que uma peça invade a outra, em mm³; o certo é 0):",
);
let problemas = conferirPares(peca, [
  ["varredura", "coluna"],
  ["varredura", "garganta"],
  ["varredura", "servo"],
  ["varredura", "garrafa"],
  ["comporta", "cubo"],
  ["cubo", "mesa"],
  ["cubo", "servo"],
  ["cubo", "coluna"],
  ["mesa", "coluna"],
  ["mesa", "servo"],
  ["mesa", "garganta"],
  ["servo", "coluna"],
  ["garganta", "coluna"],
  ["garrafa", "coluna"],
  ["garrafa", "garganta"],
  ["varredura", "mesa"],
]);

// a comporta tampa a garganta quando serve, e o bolso fica em cima da mesa quando enche
const boca = circle(F[0], F[1], rBocaGarganta);
const tampa = boca.subtract(planoComporta().rotate(P.giro)).area();
const fundoBolso = boca.subtract(planoMesa()).area();
const sobreSaida = circle(E[0], E[1], P.raioBolso)
  .subtract(circle(E[0], E[1], P.mesa.furoSaidaR))
  .area();
problemas += linha(
  tampa < 0.5,
  `garganta tampada pela comporta em ${P.giro}°: ${tampa.toFixed(2)} mm² descobertos`,
);
// com 1 mm de sobra em volta da boca da garganta (Ø ${2 * rBocaGarganta}, ponta cortada ${P.garganta.corte} mm)
const sobra = circle(F[0], F[1], rBocaGarganta + 1)
  .subtract(planoComporta().rotate(P.giro))
  .area();
problemas += linha(
  sobra < 0.5,
  `boca da garganta de Ø ${(2 * rBocaGarganta).toFixed(0)} (ponta cortada ${P.garganta.corte} mm) com 1 mm de sobra dentro da comporta${sobra < 0.5 ? "" : `: falta ${sobra.toFixed(1)} mm²`}`,
);
problemas += linha(
  fundoBolso < 0.5,
  `fundo do bolso fechado pela mesa em 0°: ${fundoBolso.toFixed(2)} mm² abertos`,
);
problemas += linha(
  sobreSaida < 0.5,
  `bolso inteiro sobre o furo de saída em ${P.giro}°: ${sobreSaida.toFixed(2)} mm² fora`,
);
// o cubo girado um canto (60°) não pode caber no encaixe da comporta
const sobraErrada = sextChave(0).rotate(60).subtract(sextChave(M.folga)).area();
problemas += linha(
  sobraErrada > 1,
  `comporta só encaixa numa posição: virada um canto, sobram ${sobraErrada.toFixed(1)} mm² do cubo`,
);

// Uma chave de fenda reta (Ø 6) desce em cima de cada parafuso, na ordem da montagem:
// o pé é parafusado com a coluna sozinha, e o servo antes do cubo e da mesa.
const chave = (x, y, z0) => cyl(x, y, z0, 400, 3, 3, 24);
const xcServo = (S.eixoDaPonta - (S.L - S.eixoDaPonta)) / 2;
const parafusos = [
  ...C.peFuros.map(([x, y]) => ["pé", x, y, 5.5]),
  ...[
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].map(([a, b]) => [
    "servo",
    xcServo + (a * S.furosL) / 2,
    (b * S.furosW) / 2,
    C.prateleiraTopo + S.abaEsp + 3,
  ]),
];
const presos = parafusos.filter(
  ([, x, y, z0]) => chave(x, y, z0).intersect(peca.coluna).volume() > 0.5,
);
problemas += linha(
  presos.length === 0,
  `chave de fenda alcança de cima os ${parafusos.length} parafusos (pé e servo)${presos.length ? `; bloqueados: ${presos.map(([n, x, y]) => `${n} em (${x.toFixed(0)}, ${y.toFixed(0)})`).join(", ")}` : ""}`,
);
// só com a coluna, a mesa tomba para a frente até encostar na base do cubo
const margemMesa = equilibrioDaMesa(apoiosDaColuna());
linha(
  margemMesa > 0,
  margemMesa > 0
    ? "mesa em pé só com o apoio da coluna"
    : `mesa NÃO fica em pé só com o apoio da coluna (peso ${(-margemMesa).toFixed(0)} mm para fora): calce por baixo na bancada; no aparelho final, use a capa-baixo-com-bico`,
  true,
);
linha(
  anguloCone >= 50,
  `parede da garganta a ${anguloCone.toFixed(0)}° (ração escorre acima de ~45°)`,
  true,
);

cabecalhoArquivos("kit");
problemas += salvar("kit", "coluna", noPrato(coluna(), [0, -90, 0]));
problemas += salvar("kit", "mesa", noPrato(mesa(), [180, 0, 0]));
for (const t of M.espessuras)
  problemas += salvar("kit", `comporta-${t}mm`, noPrato(comporta(t)));
problemas += salvar("kit", "cubo", noPrato(cubo()));
problemas += salvar("kit", "garganta", noPrato(garganta(), [180, 0, 0]));
problemas += salvar("kit", "calco-2mm", noPrato(calco()));
problemas += salvar("kit", "cupom-furos", noPrato(cupom()));
problemas += salvar("kit", "cupom-macho", noPrato(cupomMacho()));

console.log(
  problemas
    ? `\n${problemas} problema(s). Não imprima antes de corrigir.`
    : `\nKit conferido: nenhuma peça invade outra, a chave alcança todos os parafusos e tudo cabe na ${M.impressora.nome}.`,
);
console.log(
  `Alturas: prateleira do servo ${C.prateleiraTopo} mm, mesa ${zMesa.toFixed(1)} mm, boca da garganta ${zGarganta.toFixed(1)} mm acima da tábua.`,
);
process.exitCode = problemas ? 1 : 0;
