# Peças impressas do dispenser

As peças do dispenser de garrafa, desenhadas por código (biblioteca [manifold-3d](https://github.com/elalish/manifold)). São dois conjuntos:

| Conjunto | Para quê | Arquivos | Marco |
|---|---|---|---|
| **Kit de teste** | O mecanismo: coluna, mesa, comporta, cubo e garganta. Testa a dose com ração de verdade, na bancada | [`stl/kit/`](stl/kit/) | M4 |
| **Revestimento** | O aparelho final: pedestal com a balança e a eletrônica, capa, coluna da tampa, tampa com o sensor de nível, prato e bico | [`stl/revestimento/`](stl/revestimento/) | M9 |

As peças do kit continuam no aparelho final. Só o pé da coluna passa da tábua para o pedestal.

Os `.stl` já saem deitados na posição de impressão e conferidos. A cada geração, o script monta tudo e confere três coisas:
- nenhuma peça invade outra;
- as peças que saem para lavar saem sem esbarrar;
- cada peça cabe na impressora.

Se alguma conferência falhar, ele avisa "Não imprima antes de corrigir".

## 1. Antes de imprimir, confira as medidas

Todas as medidas que dependem do que você comprou ficam em [`medidas.mjs`](medidas.mjs). Se alguma for diferente, mude lá e gere de novo (seção 2).

| Medida | Valor no arquivo | Como medir | Afeta |
|---|---|---|---|
| Diâmetro do corpo da garrafa (`garrafaD`) | 105 mm | Passe uma fita métrica em volta da garrafa e divida por 3,14. Exemplo: 33 cm dá 105 mm | Garganta, coluna |
| Diâmetro do disco redondo do servo (`discoServoD`) | 21 mm | É o braço redondo que vem no saquinho do servo. Meça com régua ou paquímetro | Cubo |
| Altura do disco acima da caixa do servo (`discoServoTopo`) | 6 mm | Encaixe o disco no eixo e meça da tampa da caixa até o topo do disco | Altura de tudo |
| Maior medida do grão de ração (`espessuras`) | grão de 8 mm, comportas de 10 e 12 mm | Meça 5 grãos e pegue o maior. A espessura da comporta é 1,2 × essa medida | Comportas |
| Altura do corpo da garrafa (`garrafaCorpo`) | 215 mm | Depois de cortar o fundo, meça do ponto onde o ombro chega ao diâmetro cheio até a borda do corte | Coluna da tampa, tampa |
| Tigela (`tigela`) | base Ø 92, borda Ø 132, altura 37 mm | Régua na base, na borda e na altura | Prato, posição do bico |
| Impressora (`impressora`) | Bambu Lab A1 mini, 180 × 180 × 180 mm | — | Conferência de tamanho |

O servo é o MG996R padrão: caixa de 40,7 × 19,7 mm e furos a 49,5 × 10 mm. Se o seu for diferente, as medidas estão em `P.servo`, em `kit.mjs`.

## 2. Gerar os arquivos de novo

Precisa de Node 24 e pnpm. Dentro de `cad/`:

```
pnpm install
pnpm stl                 # kit e revestimento
pnpm stl:kit             # só o kit
pnpm stl:revestimento    # só o revestimento
```

Cada linha da conferência precisa sair `ok`.

### Na Bambu Lab A1 mini

A A1 mini imprime em 180 × 180 mm, até 180 mm de altura. Todas as peças cabem nela, com 5 mm de sobra de cada lado para uma borda (brim), se o fatiador colocar. A mesa aquecida vai até 80 °C (o PETG pede ~70 °C), e o bico de 0,4 mm que vem nela é o que as peças usam.

No Bambu Studio:
- **Importar os STLs.** Se ele perguntar se quer juntar os arquivos num objeto só, responda que não.
- **Não use "orientação automática".** Os arquivos já estão na melhor posição.
- **Perfil e suporte:** perfil do filamento (PETG HF, PETG genérico ou PLA) e **suporte desligado**.
- **Placa:** a de PEI texturizada que vem com a A1 mini é a certa para PETG. Na lisa, passe cola bastão antes, senão o PETG gruda demais.

## 3. Kit de teste (M4)

### 3.1 O que imprimir

| Arquivo | Qtd. | Material | Como imprimir |
|---|---|---|---|
| `cupom-furos` + `cupom-macho` | 1 de cada | PETG | 20% de preenchimento. Se der, imprima antes do resto (seção 3.2) |
| `coluna` | 1 | PETG, qualquer cor | Já está deitada sobre as costas. 4 perímetros, 25% de preenchimento |
| `mesa` | 1 | **PETG natural** | Já está de cabeça para baixo. 5 camadas em cima e embaixo |
| `comporta-10mm` e `comporta-12mm` | 1 de cada | **PETG natural** | 4 perímetros, 20% de preenchimento |
| `cubo` | 1 | PETG | 100% de preenchimento. O teto do rebaixo do disco é uma ponte curta, e é normal sair um pouco caído |
| `garganta` | 1 | **PETG natural** | Já está de cabeça para baixo, com a aba na mesa |
| `calco-2mm` | 1 (são 2 peças no arquivo) | PETG | 100%. Só serve para a comporta de 12 mm |

"Natural" quer dizer PETG sem pigmento, porque essas peças encostam na ração (decisão D14 do plano). O kit gasta uns **250 g de filamento**.

**Qual comporta imprimir:** as duas, e o teste com a ração decide. A de 10 mm serve para grão de até 8 mm. A de 12 mm é a reserva, para grão maior ou para quando a de 10 mm travar.

**Placas na A1 mini:**
1. cupom;
2. coluna;
3. garganta + cubo + calço;
4. as duas comportas;
5. mesa.

### 3.2 O cupom de encaixe

O `cupom-furos` tem 3 sextavados e 3 furos de pino, com folga de 0,1, 0,2 e 0,3 mm de cada lado, marcados com 1, 2 ou 3 marcas na borda. Encaixe o `cupom-macho` em cada um e escolha o mais justo que entra e sai com a mão, sem forçar e sem balançar.

- **Se for o de 2 marcas:** nada a fazer.
- **Se for outro:** mude `folga` em `medidas.mjs` e gere de novo.
- **Se for imprimir tudo de uma vez:** mande com 0,2. Se a comporta ficar justa, lixe de leve o sextavado do cubo; se ficar folgada, reimprima só a comporta.

### 3.3 Parafusos

- **4 parafusos M3 de 12 a 16 mm, com porca e arruela**, para o servo. Os dois de trás você alcança pelo vão no meio do apoio da mesa, com uma chave de haste de uns 10 cm.
- **3 parafusos de madeira de ~3,5 × 16 mm**, para prender o pé da coluna numa tábua de uns 25 × 20 cm.
- **Os parafusos que vêm com o servo:** o do centro e os pequenos do disco.
- **Um copo de até 7 cm de altura**, embaixo do furo de saída da mesa, que fica a 83 mm da tábua.

### 3.4 Montagem

1. **Coluna.** Parafuse o pé na tábua, perto de uma das bordas curtas.
2. **Servo.** Entra por cima na prateleira, com o eixo longe da coluna. Prenda com os 4 M3.
3. **Servo a 90°.** Com o ESP32 (M3), leve o servo ao meio do curso antes de encaixar o disco.
4. **Disco e cubo.**
   1. Prenda o disco no rebaixo do cubo com os parafusinhos dele (um furo-guia de 1,5 mm ajuda).
   2. Encaixe o conjunto no eixo com o **canto cortado do sextavado apontando para longe da coluna**.
   3. Aperte o parafuso do centro.
5. **Mesa.** Os dois pinos entram no apoio da coluna, e o sextavado passa pelo furo do meio.
6. **Comporta.** Só entra numa posição, com o canto cortado do lado do bolso.
7. **Garganta.** Os pinos da aba entram nos trilhos. Com a comporta de 12 mm, ponha um calço em cada trilho.
8. **Garrafa.** Corte o gargalo onde o ombro passa de Ø 54 mm (17 cm de circunferência) e corte o fundo. Encaixe de boca para baixo na garganta.

**Para tirar a mesa:** levante uns 2 cm, puxe para o lado da garganta até ela sair de baixo do trilho da frente, e tire.

### 3.5 Ajuste fino dos ângulos

O disco encaixa no eixo em passos de ~14°, então o ajuste fino é por software. Use o teste do servo do servidor (rota `servo/test`, comando `testar_servo` do [protocolo MQTT](../docs/protocolo-mqtt.md)):

1. Sem a garrafa, ajuste o `anguloEncher` até o bolso ficar centrado embaixo da garganta.
2. O `anguloServir` é o `anguloEncher` mais 60° ou menos 60°: use o lado em que o bolso vai para o furo de saída. Confira se o bolso fica inteiro sobre o furo, porque a sobra é só 1 mm de cada lado.

## 4. Revestimento (M9)

### 4.1 Como ficou

| | Medida |
|---|---|
| Altura total, com a tampa | 432 mm |
| Borda da tigela | 99 mm do chão |
| Pedestal | 170 × 323 × 63 mm, frente em meia-lua em volta da tigela |
| Capa | 169 × 151 × 174 mm, em duas peças empilhadas |
| Coluna da tampa | 60 × 42 × 369 mm, em três peças, atrás da capa |

O desenho parte do [modelo 3D](https://claude.ai/artifact/6WYF1TqG1M9dxTngaVKYsh), mas **não é igual a ele**. A parte da dose é a mesma: bolso, giro de 60°, leque, furo de saída e cone da garganta. A estrutura foi redesenhada para imprimir na A1 mini, alcançar os parafusos e lavar sem ferramenta. As diferenças principais:

- **Disposição.** A coluna fica ao lado do servo, não atrás dele. A garganta tem aba e apoia em dois trilhos, e a garrafa fica 15 mm fora do centro da capa. Por isso a capa ficou mais larga e mais rasa que a do modelo (169 × 151 mm contra 160 × 206).
- **Capa em duas peças empilhadas.** A **capa de baixo** fica parafusada no pedestal: esconde o servo e a coluna e tem a rampa sobre a tigela. A **capa de cima** só apoia nela, centralizada por uma aba, e sai inteira para cima na hora de lavar. Cada uma cabe na A1 mini, então as 4 partes previstas no plano viraram 2.
- **Coluna da tampa atrás da capa,** parafusada no pedestal. A capa sai sem esbarrar nela, e a cantoneira da parede segura o conjunto pela base.
- **Prato e tampa.** O prato tem 8 mm com rebaixo para a tigela, no lugar de 4 mm com anel. A tampa não tem o aro que entra na garrafa: a dobradiça é que a centraliza.
- **Bico separado,** em PETG natural. É uma caixinha embaixo do furo de saída da mesa, com o fundo a 39°. Ela apoia em duas orelhas sobre a rampa da capa e atravessa a rampa por um rasgo. A ração sai 8 mm acima da borda da tigela, 13 mm para dentro.

### 4.2 O que imprimir

| Arquivo | Material | Como imprimir |
|---|---|---|
| `pedestal-tras` | PLA ou PETG, qualquer cor | Já está de cabeça para baixo (tampo na mesa). 3 perímetros, 20% |
| `pedestal-frente` | PLA ou PETG | Idem |
| `fundo-tras` | PLA ou PETG | Como está. Chapa de 3 mm com os rasgos das abraçadeiras |
| `fundo-frente` | PLA ou PETG | Como está, com o apoio da célula e os pinos dos batentes para cima. 4 perímetros |
| `prato` | PLA ou PETG | Como está. 25%, 4 camadas em cima |
| `espacador-celula` | PLA ou PETG | 100% |
| `capa-baixo` | PLA ou PETG | De pé, como está. A rampa a 45° dispensa suporte |
| `capa-cima` | PLA ou PETG | Já está de cabeça para baixo. 5 camadas em cima: o tampo aguenta o gato |
| `coluna-tampa-1`, `-2` e `-3` | PLA ou PETG | De pé, como estão. A de baixo tem a flange; a de cima, a dobradiça |
| `tampa` | PLA ou PETG | Como está. O alojamento do sensor fica virado para a mesa |
| `bico` | **PETG natural** | Já está deitado sobre o fundo. Encosta na ração |

Nada pede suporte. Somando as peças maciças dá ~1,6 kg; com o preenchimento acima, o revestimento gasta perto de **1 kg de filamento**.

Na A1 mini, cada peça grande vai sozinha numa placa. As pequenas podem dividir placa:
- coluna-tampa-1 + coluna-tampa-2;
- prato + espaçador;
- tampa + bico, se forem do mesmo material.

### 4.3 Parafusos e o resto

| Onde | O quê |
|---|---|
| Pé da coluna do kit no pedestal | 3 parafusos **M4 × 20** com porca e arruela (os furos do pé são de 4,5 mm) |
| As duas metades do pedestal | 3 parafusos M3 × 10 com porca, pela parede do meio |
| Fundos do pedestal | 8 parafusos M3 × 10, entrando direto no plástico dos pilares |
| Capa de baixo no pedestal | 3 parafusos M3 × 10 com porca |
| Coluna da tampa no pedestal | 4 parafusos M3 × 10 com porca |
| Juntas da coluna da tampa | 2 parafusos M3 × 8, pelas costas, entrando direto no plástico |
| Dobradiça da tampa | 1 parafuso M3 × 30 com porca (de preferência autotravante) |
| Célula de carga, ponta fixa | 2 parafusos na rosca dessa ponta (M4 ou M5) × 30 mm, por baixo do fundo |
| Célula de carga, ponta livre | 2 parafusos na rosca dessa ponta × 20 mm, por cima do prato |
| Batentes da balança | 3 parafusos M3 × 16 com porca (a porca fica presa embaixo do prato) |
| Cantoneira | 1 cantoneira em L, 2 parafusos de madeira 3 × 12 na coluna da tampa (há furos-guia dos dois lados, perto do topo) e bucha com parafuso na parede |
| Embaixo do pedestal | 6 pés de borracha adesivos de 3 mm |
| Eletrônica | Abraçadeiras de nylon finas (2,5 mm), passando pelos rasgos do fundo de trás |
| Sensor de nível | Cola quente ou fita dupla face, no alojamento da tampa |

### 4.4 Montagem

Faça na ordem: tudo que tem porca embaixo do tampo do pedestal vai antes dos fundos.

1. **Pedestal.** Una as duas metades com os 3 M3 pela parede do meio.
2. **Capa de baixo.** Apoie no pedestal e parafuse as 3 abas por dentro, com a porca embaixo do tampo.
3. **Coluna do kit, já com o servo.**
   1. Desça a coluna por dentro da capa de baixo.
   2. Passe o cabo do servo pelo furo do tampo.
   3. Parafuse o pé com os 3 M4 × 20.
4. **Coluna da tampa.**
   1. Parafuse a flange da peça 1 atrás da capa.
   2. Encaixe as peças 2 e 3, com um parafuso M3 × 8 em cada junta, pelas costas.
5. **Tampa.**
   1. Cole o sensor no alojamento, olhando para baixo.
   2. Passe o cabo pela canaleta, depois pelo furo da coluna logo abaixo da dobradiça, e desça até o pedestal.
   3. Monte a dobradiça com o M3 × 30.
6. **Balança.** Parafuse a ponta fixa da célula no apoio do `fundo-frente`, por baixo, com a **seta da célula apontando para baixo**. Passe o cabo pelo furo da parede do meio.
7. **Eletrônica.** ESP32, mini protoboard, HX711, borne e capacitor no `fundo-tras`, presos com abraçadeiras. O cabo de 5 V entra pelo recorte rente ao chão, na parede de trás, e passa por um par de rasgos logo depois, que segura o cabo.
8. **Fundos.** Parafuse os dois fundos e cole os pés de borracha.
9. **Prato.** Pelo vão de cima, ponha o espaçador sobre a ponta livre da célula e o prato por cima, e aperte os 2 parafusos por cima do prato.
10. **Batentes.** Ponha os 3 parafusos M3 × 16 com a porca no encaixe de baixo do prato. Rosqueie cada um até encostar no pino do fundo e volte **uma volta inteira** (0,5 mm). Depois refaça a tara e a calibração (M5).
11. **Mecanismo, como no kit.** Servo a 90°, cubo, **bico** (apoiado na rampa da capa, embaixo do furo da mesa), mesa, comporta e garganta.
12. **Capa de cima.** Desça por cima de tudo até encaixar na aba da capa de baixo.
13. **Garrafa e tigela.** Garrafa pelo furo do tampo, tampa fechada, tigela no prato.
14. **Parede.** Encoste na parede e prenda a coluna da tampa com a cantoneira (seção 5.2 do plano: sem ela, o conjunto tomba com um empurrão pequeno).

### 4.5 Para lavar

Tudo sai sem ferramenta, nesta ordem:
1. Abra a tampa e tire a garrafa por cima.
2. Levante a capa de cima uns 11 cm e tire.
3. Tire a garganta, a comporta e a mesa, como no kit (seção 3.4).
4. Por último, levante o bico para fora do rasgo da rampa.

O servo, o cubo, a coluna e a capa de baixo ficam no lugar. A tigela sai do prato a qualquer hora.

## 5. Como o código está organizado

| Arquivo | O quê |
|---|---|
| [`medidas.mjs`](medidas.mjs) | O que você mede e a impressora. É o único arquivo que você precisa mexer |
| [`kit.mjs`](kit.mjs) | O desenho do mecanismo (`P`), as posições da montagem e uma função por peça |
| [`revestimento.mjs`](revestimento.mjs) | O desenho do revestimento, em volta do kit, e a montagem completa |
| [`gerar-kit.mjs`](gerar-kit.mjs), [`gerar-revestimento.mjs`](gerar-revestimento.mjs) | Montam, conferem e gravam os STLs |
| [`base.mjs`](base.mjs) | Formas básicas, gravação do STL e as funções de conferência |

**Coordenadas:** z = 0 é a tábua no kit e o chão no revestimento. x vai da coluna para a garganta, e y positivo é a frente, onde fica a tigela.

**Conferências do kit:**
- volume que cada par de peças invade uma na outra, com a comporta varrendo de 0° a 60°;
- a comporta tampa a garganta ao servir, e a mesa fecha o fundo do bolso ao encher;
- o bolso fica inteiro sobre o furo de saída;
- a comporta só encaixa numa posição;
- uma chave de fenda reta alcança os 7 parafusos;
- a parede da garganta tem a inclinação para a ração escorrer.

**Conferências do revestimento:**
- os 230 pares de peças da montagem completa (kit, revestimento, tigela e garrafa);
- a tampa abre até 100°;
- a capa de cima sobe 11 cm, a mesa levanta e o bico sai pelo rasgo, sem esbarrar em nada;
- a ponta do bico fica dentro da tigela e acima da borda;
- o fundo do bico tem a inclinação para a ração escorrer.

**Regra das booleanas:** as peças que se somam ou se cortam sempre se cruzam um pouco, nunca encostam face com face. Face coincidente vira triângulo de área zero, e o STL sai com furo.
