import { describe, expect, it } from "vitest";
import { Pause } from "./pause.js";

const TODAY = "2026-11-10";

describe("Pause", () => {
  it("até um dia: vale até o fim daquele dia, inclusive", () => {
    const pause = Pause.create("2026-11-12", TODAY);

    expect(pause.until).toBe("2026-11-12");
    expect(pause.activeOn("2026-11-10")).toBe(true);
    expect(pause.activeOn("2026-11-12")).toBe(true);
    expect(pause.activeOn("2026-11-13")).toBe(false);
  });

  it("até hoje é aceita: pula o que falta de hoje", () => {
    expect(Pause.create(TODAY, TODAY).activeOn(TODAY)).toBe(true);
  });

  it("até alguém religar: vale para sempre", () => {
    const pause = Pause.create(null, TODAY);

    expect(pause.until).toBeNull();
    expect(pause.activeOn("2030-01-01")).toBe(true);
  });

  it.each([
    ["ontem", "2026-11-09"],
    ["um dia que não existe", "2026-02-30"],
    ["outro formato", "12/11/2026"],
    ["texto vazio", ""],
  ])("%s: pausa_invalida", (_, until) => {
    expect(() => Pause.create(until, TODAY)).toThrow(
      expect.objectContaining({ codigo: "pausa_invalida" }),
    );
  });

  it("restore aceita uma pausa que já passou: o dado salvo não é refeito", () => {
    const pause = Pause.restore("2026-11-01");

    expect(pause.activeOn(TODAY)).toBe(false);
  });
});
