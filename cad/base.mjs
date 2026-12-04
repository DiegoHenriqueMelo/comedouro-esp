// Ferramentas comuns: biblioteca de sólidos, formas básicas, arquivo STL e conferências.
// Medidas em mm. Regra das booleanas: as peças se cruzam, nunca encostam face com face
// (superfície coincidente vira triângulo de área zero no STL, e o arquivo sai com furo).
import { mkdirSync, writeFileSync } from "node:fs";
import Module from "manifold-3d";
import { MEDIDAS } from "./medidas.mjs";

const wasm = await Module();
wasm.setup();
export const { Manifold, CrossSection } = wasm;
export const DEG = Math.PI / 180;
export const SEGS = 128;

export const box = (x0, x1, y0, y1, z0, z1) =>
  Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
export const cyl = (x, y, z0, h, r1, r2 = r1, n = SEGS) =>
  Manifold.cylinder(h, r1, r2, n).translate([x, y, z0]);
// cilindro deitado, ao longo de x (a partir de x0) ou de y (a partir de y0)
export const cylX = (x0, y, z, len, r, n = 48) =>
  Manifold.cylinder(len, r, r, n).rotate([0, 90, 0]).translate([x0, y, z]);
export const cylY = (x, y0, z, len, r, n = 48) =>
  Manifold.cylinder(len, r, r, n).rotate([-90, 0, 0]).translate([x, y0, z]);
export const circle = (x, y, r, n = SEGS) =>
  CrossSection.circle(r, n).translate([x, y]);
export const rect = (x0, x1, y0, y1) =>
  CrossSection.square([x1 - x0, y1 - y0]).translate([x0, y0]);
// retângulo de cantos arredondados
export const rrect = (x0, x1, y0, y1, r) =>
  rect(x0 + r, x1 - r, y0 + r, y1 - r).offset(r, "Round", 2, 64);
export const uniao = (lista) =>
  lista.length === 1 ? lista[0] : Manifold.union(lista);
// sombra de um sólido visto de cima: junta fatias horizontais (o project() da biblioteca volta vazio aqui)
export function sombra(m, passo = 0.5) {
  const b = m.boundingBox(),
    fatias = [];
  for (let z = b.min[2] + 0.01; z < b.max[2]; z += passo)
    fatias.push(m.slice(z));
  fatias.push(m.slice(b.max[2] - 0.01));
  return CrossSection.union(fatias);
}

// polígono sempre no sentido anti-horário (no horário a biblioteca entende como furo)
export function poly(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i],
      [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return CrossSection.ofPolygons([a < 0 ? [...pts].reverse() : pts]);
}
// forma desenhada no plano y-z (vista de lado), estendida ao longo de x
export const extrudarYZ = (cs, x0, x1) =>
  Manifold.extrude(cs, x1 - x0)
    .rotate([90, 0, 90])
    .translate([x0, 0, 0]);
export const prismaYZ = (pts, x0, x1) => extrudarYZ(poly(pts), x0, x1);
export function fan(r, a0, a1) {
  const pts = [[0, 0]];
  for (let a = a0; a <= a1 + 1e-9; a += (a1 - a0) / 96)
    pts.push([r * Math.cos(a * DEG), r * Math.sin(a * DEG)]);
  return poly(pts);
}
export function hex(af) {
  const R = af / Math.sqrt(3);
  const pts = [];
  for (let k = 0; k < 6; k++)
    pts.push([R * Math.cos(k * 60 * DEG), R * Math.sin(k * 60 * DEG)]);
  return poly(pts);
}
// o offset deixa pontos quase coincidentes; simplify limpa, senão o STL sai com arestas abertas
export const closing = (cs, r) =>
  cs.offset(r, "Round", 2, SEGS).offset(-r, "Round", 2, SEGS).simplify(0.01); // arredonda cantos internos
export const opening = (cs, r) =>
  cs.offset(-r, "Round", 2, SEGS).offset(r, "Round", 2, SEGS).simplify(0.01); // arredonda cantos externos
export const slot = (x, y, r, half) =>
  CrossSection.hull([circle(x - half, y, r, 48), circle(x + half, y, r, 48)]);
// triângulo de reforço no plano x-z, com espessura em y
export function gusset(pts, y0, th) {
  return Manifold.extrude(poly(pts), th)
    .rotate([90, 0, 0])
    .translate([0, y0 + th, 0]);
}

// Rosca trapezoidal com flancos a 45° (imprime sem suporte), em volta do eixo z, a partir de `raio` (o fundo da rosca).
// O sólido é maciço: tudo com r ≤ perfil. A hélice é a mesma para qualquer z (a fase vem da altura absoluta),
// então uma rosca de fora e a de dentro geradas aqui sempre casam. `extra` engrossa tudo: é a folga da rosca de dentro.
export function rosca(raio, prof, passo, z0, altura, extra = 0, pontos = 96) {
  const raiz = 0.5 / passo,
    flanco = prof / passo;
  const pts = [];
  for (let i = 0; i < pontos; i++) {
    const u = i / pontos;
    const f =
      u < raiz
        ? 0
        : u < raiz + flanco
          ? (u - raiz) / flanco
          : u < 1 - flanco
            ? 1
            : (1 - u) / flanco;
    const r = raio + extra + prof * f,
      a = u * 2 * Math.PI;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const voltas = altura / passo;
  return Manifold.extrude(
    poly(pts),
    altura,
    Math.ceil(voltas * pontos),
    voltas * 360,
  )
    .rotate([0, 0, (z0 / passo) * 360])
    .translate([0, 0, z0]);
}

/* ---------- conferências ---------- */
// imprime uma linha "ok/ERRO" e devolve 1 se deu problema
export function linha(ok, texto, aviso = false) {
  console.log(`  ${ok ? "ok " : aviso ? "AVISO" : "ERRO"} ${texto}`);
  return ok || aviso ? 0 : 1;
}
// volume que cada par de peças montadas invade uma na outra (o certo é 0)
export function conferirPares(peca, pares, mostrarTodos = true) {
  let problemas = 0;
  for (const [a, b] of pares) {
    const v = peca[a].intersect(peca[b]).volume();
    if (v >= 0.5 || mostrarTodos)
      problemas += linha(
        v < 0.5,
        `${`${a} × ${b}`.padEnd(30)} ${v.toFixed(2)}`,
      );
  }
  return problemas;
}
// todos os pares de uma lista, menos os que se tocam de propósito
export function todosOsPares(nomes, exceto = []) {
  const pula = new Set(exceto.map(([a, b]) => [a, b].sort().join("|")));
  const pares = [];
  for (let i = 0; i < nomes.length; i++)
    for (let j = i + 1; j < nomes.length; j++)
      if (!pula.has([nomes[i], nomes[j]].sort().join("|")))
        pares.push([nomes[i], nomes[j]]);
  return pares;
}

// centro de massa (x, y) e volume de um sólido, pela malha
export function centroDeMassa(m) {
  const { vertProperties: V, triVerts: T, numProp: n } = m.getMesh();
  let vol = 0,
    cx = 0,
    cy = 0;
  for (let i = 0; i < T.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) =>
      [0, 1, 2].map((j) => V[T[i + k] * n + j]),
    );
    const v =
      (a[0] * (b[1] * c[2] - b[2] * c[1]) -
        a[1] * (b[0] * c[2] - b[2] * c[0]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6;
    vol += v;
    cx += (v * (a[0] + b[0] + c[0])) / 4;
    cy += (v * (a[1] + b[1] + c[1])) / 4;
  }
  return { x: cx / vol, y: cy / vol, vol };
}
// quanto um ponto está para dentro do contorno dos apoios, em mm (negativo: fora, a peça tomba)
export function margemNoApoio([x, y], apoios) {
  const p = CrossSection.hull(apoios).toPolygons()[0];
  let d = Infinity;
  p.forEach(([x0, y0], i) => {
    const [x1, y1] = p[(i + 1) % p.length];
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L > 1e-9)
      d = Math.min(d, ((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / L);
  });
  return d;
}
// pedaços que, na impressão, começariam no ar (camadas de 0,2 mm)
export function ilhasNoAr(m, camada = 0.2) {
  const b = m.boundingBox();
  let antes = null,
    ilhas = 0;
  for (let z = b.min[2] + camada / 2; z < b.max[2]; z += camada) {
    const fatia = m.slice(z);
    if (antes)
      for (const p of fatia.decompose())
        if (p.area() > 0.05 && p.intersect(antes).area() < 0.01) ilhas++;
    antes = fatia;
  }
  return ilhas;
}

/* ---------- arquivos STL, já na posição de impressão ---------- */
export function noPrato(m, rot) {
  const r = rot ? m.rotate(rot) : m,
    b = r.boundingBox();
  return r.translate([
    -(b.min[0] + b.max[0]) / 2,
    -(b.min[1] + b.max[1]) / 2,
    -b.min[2],
  ]);
}
export function cabecalhoArquivos(pasta) {
  const I = MEDIDAS.impressora;
  console.log(
    `\nArquivos em stl/${pasta}/ (medidas na posição de impressão; ${I.nome}: ${I.mesa.join(" × ")} mm, com ${I.margem} mm de sobra por lado):`,
  );
}
// grava o STL binário e devolve 1 se a peça não cabe na impressora
export function salvar(pasta, nome, m) {
  if (m.isEmpty() || !(m.volume() > 0))
    throw new Error(`${nome}: peça vazia ou inválida`);
  const mesh = m.getMesh(),
    np = mesh.numProp,
    V = mesh.vertProperties,
    T = mesh.triVerts,
    n = T.length / 3;
  const buf = Buffer.alloc(84 + 50 * n);
  buf.write("comedouro-esp cad", 0);
  buf.writeUInt32LE(n, 80);
  for (let i = 0; i < n; i++) {
    const o = 84 + 50 * i,
      a = T[3 * i] * np,
      b = T[3 * i + 1] * np,
      c = T[3 * i + 2] * np;
    const ux = V[b] - V[a],
      uy = V[b + 1] - V[a + 1],
      uz = V[b + 2] - V[a + 2],
      vx = V[c] - V[a],
      vy = V[c + 1] - V[a + 1],
      vz = V[c + 2] - V[a + 2];
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    // cada triângulo: normal + 3 vértices, 12 números de 4 bytes
    const valores = [nx / L, ny / L, nz / L];
    for (const p of [a, b, c]) valores.push(V[p], V[p + 1], V[p + 2]);
    for (let k = 0; k < 12; k++) buf.writeFloatLE(valores[k], o + 4 * k);
  }
  mkdirSync(`stl/${pasta}`, { recursive: true });
  writeFileSync(`stl/${pasta}/${nome}.stl`, buf);
  const bb = m.boundingBox(),
    d = [0, 1, 2].map((i) => bb.max[i] - bb.min[i]);
  const I = MEDIDAS.impressora;
  const cabe =
    d[0] <= I.mesa[0] - 2 * I.margem &&
    d[1] <= I.mesa[1] - 2 * I.margem &&
    d[2] <= I.mesa[2];
  const medidas = d
    .map((v) => v.toFixed(0))
    .join(" × ")
    .padEnd(16);
  const gramas = ((m.volume() * 1.27) / 1000).toFixed(0).padStart(4);
  console.log(
    `  ${nome.padEnd(22)} ${medidas} mm  ${gramas} g (peça cheia)  ${cabe ? "" : `NÃO CABE na ${I.nome}`}`,
  );
  return cabe ? 0 : 1;
}
