// Revestimento do M9: gera os STLs, já na posição de impressão, e confere a montagem completa
// (kit + revestimento + tigela + garrafa), a tampa abrindo, a capa saindo e o caminho da ração.
// Uso, dentro de cad/:  pnpm stl:revestimento  (ou pnpm stl, que gera o kit e o revestimento)
import {
  cabecalhoArquivos,
  conferirPares,
  linha,
  noPrato,
  salvar,
  todosOsPares,
  uniao,
} from "./base.mjs";
import { MEDIDAS as M } from "./medidas.mjs";
import {
  BICO,
  bicoParaImprimir,
  CAPA,
  capaBaixo,
  capaCima,
  espacador,
  espinha1,
  espinha2,
  espinha3,
  fundoFrente,
  fundoTras,
  H,
  montagemCompleta,
  pedestalFrente,
  pedestalTras,
  pontaDoBico,
  prato,
  TAMPA,
  TIG,
  tampa,
  tampaAberta,
} from "./revestimento.mjs";

const peca = montagemCompleta();
let problemas = 0;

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
    `${pares.length} pares de peças conferidos: nenhum invade o outro`,
  );

// tampa abrindo
const bateu = [];
for (let g = 10; g <= 100; g += 10) {
  const t = tampaAberta(g);
  for (const n of ["espinha3", "garrafa", "capaCima"])
    if (t.intersect(peca[n]).volume() > 0.5) bateu.push(`${g}° × ${n}`);
}
problemas += linha(
  bateu.length === 0,
  `tampa abre até 100° sem bater${bateu.length ? `: ${bateu.join(", ")}` : ""}`,
);

// capa de cima sai para cima (depois de tirar a garrafa)
const fixo = uniao([
  peca.coluna,
  peca.mesa,
  peca.cubo,
  peca.garganta,
  peca.servo,
  peca.varredura,
  peca.bico,
  peca.capaBaixo,
  peca.espinha1,
  peca.espinha2,
  peca.espinha3,
]);
let capaPresa = null;
for (let dz = 5; dz <= 110 && capaPresa === null; dz += 5)
  if (peca.capaCima.translate([0, 0, dz]).intersect(fixo).volume() > 0.5)
    capaPresa = dz;
problemas += linha(
  capaPresa === null,
  `capa de cima sobe 11 cm sem esbarrar, depois de tirar a garrafa${capaPresa ? `; bate com ${capaPresa} mm` : ""}`,
);

// a mesa levanta do sextavado (com a capa de cima, a garganta e a comporta fora)
let mesaPresa = null;
const emVolta = uniao([peca.capaBaixo, peca.bico, peca.coluna]);
for (let dz = 1; dz <= 15 && mesaPresa === null; dz += 1)
  if (peca.mesa.translate([0, 0, dz]).intersect(emVolta).volume() > 0.5)
    mesaPresa = dz;
problemas += linha(
  mesaPresa === null,
  `mesa levanta 15 mm sem esbarrar na capa nem no bico${mesaPresa ? `; bate com ${mesaPresa} mm` : ""}`,
);

// o bico sai para cima pelo rasgo da capa de baixo (com a mesa fora)
let bicoPreso = null;
for (let dz = 2; dz <= 60 && bicoPreso === null; dz += 2)
  if (peca.bico.translate([0, 0, dz]).intersect(peca.capaBaixo).volume() > 0.5)
    bicoPreso = dz;
problemas += linha(
  bicoPreso === null,
  `bico sai para cima pelo rasgo da capa${bicoPreso ? `; bate com ${bicoPreso} mm` : ""}`,
);

// caminho da ração: do furo da mesa, pelo bico, para dentro da tigela
const [px, py, pz] = pontaDoBico();
const dentroBorda = M.tigela.borda / 2 - Math.hypot(px - TIG.x, py - TIG.y);
problemas += linha(
  dentroBorda >= 5,
  `ponta do bico ${dentroBorda.toFixed(0)} mm para dentro da borda da tigela`,
);
problemas += linha(
  pz - TIG.borda >= 4,
  `ponta do bico ${(pz - TIG.borda).toFixed(0)} mm acima da borda da tigela`,
);
problemas += linha(
  BICO.alfa >= 35,
  `fundo do bico a ${BICO.alfa}° (a ração escorre no PETG acima de ~35°)`,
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
S("capa-baixo", noPrato(capaBaixo()));
S("capa-cima", noPrato(capaCima(), [180, 0, 0]));
S("coluna-tampa-1", noPrato(espinha1()));
S("coluna-tampa-2", noPrato(espinha2()));
S("coluna-tampa-3", noPrato(espinha3()));
S("tampa", noPrato(tampa()));
S("bico", noPrato(bicoParaImprimir()));

console.log(
  problemas
    ? `\n${problemas} problema(s). Não imprima antes de corrigir.`
    : `\nRevestimento conferido: nenhuma peça invade outra, tudo sai para lavar e cabe na ${M.impressora.nome}.`,
);
console.log(
  `Alturas: tampo do pedestal ${H} mm, borda da tigela ${TIG.borda.toFixed(0)} mm, capa até ${CAPA.zTopo.toFixed(0)} mm, tampa em ${TAMPA.zTopo.toFixed(0)} mm (altura total).`,
);
process.exitCode = problemas ? 1 : 0;
