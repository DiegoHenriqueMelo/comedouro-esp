// Revestimento do M9: gera os STLs, já na posição de impressão, e confere a montagem completa
// (kit + revestimento + tigela + tubo), a tampa abrindo, as peças saindo para lavar e o caminho da ração.
// Uso, dentro de cad/:  pnpm stl:revestimento  (ou pnpm stl, que gera o kit e o revestimento)
import {
  cabecalhoArquivos,
  circle,
  conferirPares,
  ilhasNoAr,
  linha,
  noPrato,
  salvar,
  todosOsPares,
  uniao,
} from "./base.mjs";
import { E, equilibrioDaMesa, F, P, planoComporta, zMesaTopo } from "./kit.mjs";
import { MEDIDAS as M } from "./medidas.mjs";
import {
  apoiosDaMesa,
  BICO_REDONDO,
  CAPA,
  espacador,
  espinha1,
  espinha2,
  espinha3,
  fundoFrente,
  fundoTras,
  GARGANTA,
  H,
  inclinacaoDoVao,
  montagemCompleta,
  pedestalFrente,
  pedestalTras,
  pontaDoBicoRedondo,
  prato,
  RECUO_COLUNA,
  TAMPA,
  TIG,
  TUBO,
  tampa,
  tampaAberta,
  tuboParaImprimir,
} from "./revestimento.mjs";

const peca = montagemCompleta();
let problemas = 0;
const toca = (a, b) => a.intersect(b).volume() > 0.5;

console.log(
  "\nConferência da montagem completa (volume que uma peça invade a outra, em mm³; o certo é 0):",
);
// o cubo gira junto com a comporta, então não entra contra a varredura dela
const pares = todosOsPares(Object.keys(peca), [["cubo", "varredura"]]);
const ruins = conferirPares(peca, pares, false);
problemas += ruins;
if (!ruins)
  linha(
    true,
    `${pares.length} pares de peças conferidos: nenhum invade o outro (as roscas inclusive)`,
  );

// tampa abrindo
const bateu = [];
for (let g = 10; g <= 100; g += 10) {
  const t = tampaAberta(g);
  for (const n of ["espinha3", "tubo1", "tubo2", "capaCima"])
    if (toca(t, peca[n])) bateu.push(`${g}° × ${n}`);
}
problemas += linha(
  bateu.length === 0,
  `tampa abre até 100° sem bater${bateu.length ? `: ${bateu.join(", ")}` : ""}`,
);

// para lavar: tira os tubos, levanta a capa de cima (com a garganta), a comporta e a mesa
const fixo = uniao([
  peca.coluna,
  peca.mesa,
  peca.cubo,
  peca.servo,
  peca.varredura,
  peca.capaBaixo,
  peca.espinha1,
  peca.espinha2,
  peca.espinha3,
]);
let capaPresa = null;
for (let dz = 5; dz <= 110 && capaPresa === null; dz += 5)
  if (toca(peca.capaCima.translate([0, 0, dz]), fixo)) capaPresa = dz;
problemas += linha(
  capaPresa === null,
  `capa de cima, com a garganta, sobe 11 cm sem esbarrar, depois de tirar os tubos${capaPresa ? `; bate com ${capaPresa} mm` : ""}`,
);
let mesaPresa = null;
const emVolta = uniao([peca.capaBaixo, peca.coluna]);
for (let dz = 1; dz <= 15 && mesaPresa === null; dz += 1)
  if (toca(peca.mesa.translate([0, 0, dz]), emVolta)) mesaPresa = dz;
problemas += linha(
  mesaPresa === null,
  `mesa levanta 15 mm sem esbarrar${mesaPresa ? `; bate com ${mesaPresa} mm` : ""}`,
);

// ---------- garganta embutida na capa de cima ----------
console.log("\nGarganta na capa de cima:");
const comporta60 = planoComporta().rotate(P.giro);
const sobra = circle(F[0], F[1], GARGANTA.rBoca + 1)
  .subtract(comporta60)
  .area();
problemas += linha(
  sobra < 0.5,
  `boca de Ø ${(2 * GARGANTA.rBoca).toFixed(0)} (ponta cortada ${P.garganta.corte} mm) tampada pela comporta ao servir, com 1 mm de sobra`,
);
const vaoComporta =
  GARGANTA.zBoca - (H + zMesaTopo + Math.min(...M.espessuras));
problemas += linha(
  vaoComporta > 0.5 && vaoComporta < 2,
  `boca ${vaoComporta.toFixed(1)} mm acima da comporta de ${Math.min(...M.espessuras)} mm`,
);
problemas += linha(
  ilhasNoAr(noPrato(peca.capaCima, [180, 0, 0])) === 0,
  "capa de cima com a garganta imprime de cabeça para baixo sem suporte",
);

// ---------- tubo do reservatório ----------
console.log("\nTubo (2 peças iguais):");
const r = TUBO.rosca;
problemas += linha(
  r.prof - r.folga >= 1.5,
  `rosca de passo ${r.passo} mm: os filetes se cruzam ${(r.prof - r.folga).toFixed(1)} mm, com ${r.folga} mm de folga`,
);
problemas += linha(
  TUBO.litros >= M.reservatorioLitros,
  `reservatório com ${TUBO.litros.toFixed(1)} L (garganta incluída): cada tubo tem ${TUBO.altura} mm`,
);
problemas += linha(
  ilhasNoAr(noPrato(tuboParaImprimir(), [180, 0, 0])) === 0,
  "tubo imprime de cabeça para baixo sem suporte",
);
problemas += linha(
  ilhasNoAr(noPrato(tampa(), [180, 0, 0])) === 0,
  "tampa imprime de cabeça para baixo sem suporte",
);

// ---------- capa de baixo com o bico redondo ----------
console.log("\nCapa de baixo com bico:");
// a coluna entra por cima recuada e depois desliza para a frente, por baixo do bico
const colunaMontada = uniao([peca.coluna, peca.servo, peca.cubo]);
const bate = (y, z) =>
  toca(colunaMontada.translate([0, -y, z]), peca.capaBaixo);
let colunaPresa = false;
for (let z = 170; z >= 0; z -= 2) colunaPresa ||= bate(RECUO_COLUNA, z);
for (let y = RECUO_COLUNA; y >= 0; y--) colunaPresa ||= bate(y, 0);
problemas += linha(
  !colunaPresa,
  `coluna com o servo desce recuada ${RECUO_COLUNA} mm e desliza para a frente sem bater`,
);
const foraDaBoca = circle(E[0], E[1], P.mesa.furoSaidaR)
  .subtract(circle(E[0], E[1], BICO_REDONDO.bocaR))
  .area();
problemas += linha(
  foraDaBoca < 0.01,
  `furo da mesa (Ø ${2 * P.mesa.furoSaidaR}) inteiro dentro da boca do bico (Ø ${2 * BICO_REDONDO.bocaR}), sem degrau`,
);
const inclina = inclinacaoDoVao();
problemas += linha(
  inclina >= 35,
  `fundo do bico a ${inclina.toFixed(0)}° no mínimo (a ração escorre no PETG acima de ~35°)`,
);
const grao = Math.max(...M.espessuras) / 1.2;
problemas += linha(
  (2 * BICO_REDONDO.saidaR) / grao >= 2.5,
  `saída do bico de Ø ${2 * BICO_REDONDO.saidaR}: ${((2 * BICO_REDONDO.saidaR) / grao).toFixed(1)} vezes o maior grão previsto (${grao.toFixed(0)} mm)`,
);
const [bx, by, bz] = pontaDoBicoRedondo();
const dentro = M.tigela.borda / 2 - Math.hypot(bx - TIG.x, by - TIG.y);
problemas += linha(
  dentro >= 5 && bz - TIG.borda >= 4,
  `solta a ração ${dentro.toFixed(0)} mm para dentro da tigela e ${(bz - TIG.borda).toFixed(0)} mm acima da borda`,
);
const margem = equilibrioDaMesa(apoiosDaMesa());
problemas += linha(
  margem >= 5,
  `mesa em pé, com ${margem.toFixed(0)} mm de margem no pior caso`,
);
problemas += linha(
  ilhasNoAr(peca.capaBaixo) === 0,
  "capa de baixo com bico imprime de pé sem suporte",
);

cabecalhoArquivos("revestimento");
const S = (nome, m) => {
  problemas += salvar("revestimento", nome, m);
};
S("pedestal-tras", noPrato(pedestalTras(), [180, 0, 0]));
S("pedestal-frente", noPrato(pedestalFrente(), [180, 0, 0]));
S("fundo-tras", noPrato(fundoTras()));
S("fundo-frente", noPrato(fundoFrente()));
S("prato", noPrato(prato()));
S("espacador-celula", noPrato(espacador()));
S("capa-baixo-com-bico", noPrato(peca.capaBaixo));
S("capa-cima-com-garganta", noPrato(peca.capaCima, [180, 0, 0]));
S("tubo", noPrato(tuboParaImprimir(), [180, 0, 0]));
S("coluna-tampa-1", noPrato(espinha1()));
S("coluna-tampa-2", noPrato(espinha2()));
S("coluna-tampa-3", noPrato(espinha3()));
S("tampa", noPrato(tampa(), [180, 0, 0]));

console.log(
  problemas
    ? `\n${problemas} problema(s). Não imprima antes de corrigir.`
    : `\nRevestimento conferido: nenhuma peça invade outra, tudo sai para lavar e cabe na ${M.impressora.nome}.`,
);
console.log(
  `Alturas: tampo do pedestal ${H} mm, borda da tigela ${TIG.borda.toFixed(0)} mm, capa até ${CAPA.zTopo.toFixed(0)} mm, topo do tubo ${TUBO.topo.toFixed(0)} mm, tampa em ${TAMPA.zTopo.toFixed(0)} mm (altura total).`,
);
process.exitCode = problemas ? 1 : 0;
