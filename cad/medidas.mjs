// As medidas que dependem do que você comprou ou da sua impressora.
// Mude aqui e rode `pnpm stl`: as peças saem de novo e a montagem é conferida.
export const MEDIDAS = {
  // kit (M4)
  garrafaD: 105, // diâmetro do corpo da garrafa PET de 2 L
  discoServoD: 21, // diâmetro do disco redondo (braço) que vem com o servo
  discoServoTopo: 6, // altura do topo desse disco acima da tampa da caixa do servo, com o disco encaixado
  espessuras: [10, 12], // comportas do teste: 1,2 × a maior medida do grão (seção 5.2 do plano)
  folga: 0.2, // folga de encaixe por lado; ajuste depois de imprimir o cupom
  corteGarganta: 4, // quanto cortar da ponta do funil da garganta; acima de ~5 mm a boca passa da comporta

  // revestimento (M9)
  garrafaCorpo: 215, // altura do corpo da garrafa, do fim do ombro (onde chega a Ø 105) até o corte do fundo (só no kit)
  reservatorioLitros: 2, // o tubo impresso, em 2 peças, tem pelo menos isso de ração (garganta incluída)
  tigela: { base: 92, borda: 132, altura: 37 }, // tigela de inox: Ø da base, Ø da borda e altura

  // área de impressão; a margem por lado deixa lugar para uma borda (brim) se o fatiador puser
  impressora: { nome: "Bambu Lab A1 mini", mesa: [180, 180, 180], margem: 5 },
};
