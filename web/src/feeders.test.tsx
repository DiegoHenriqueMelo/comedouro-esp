import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api, type FeederSummary, type User } from "./api";
import { bySeverity, feederDetails, feederState } from "./messages";
import { FeedersPage } from "./pages/FeedersPage";
import { RemoveFeeder } from "./pages/SettingsPage";
import { feederPath, parseRoute } from "./router";

const ana: User = {
  id: "u1",
  nome: "Ana",
  email: "ana@example.com",
  foto: null,
};

const cozinha: FeederSummary = {
  id: "f1",
  apelido: "Cozinha",
  tipo: "simulado",
  criadoEm: "2026-11-16T12:00:00.000Z",
  online: true,
  pareado: true,
  estado: "ocioso",
  alertas: [],
  ultimaRefeicao: null,
  proximaRefeicao: null,
  garrafa: null,
  pausa: null,
};

const alerta = (tipo: string) => ({
  tipo,
  mensagem: "",
  desde: "2026-11-16T12:00:00.000Z",
});

// 10/11/2026, 14:00, no fuso do computador que roda o teste.
const now = new Date(2026, 10, 10, 14, 0);
const at = (day: number, hour: number, minute: number) =>
  new Date(2026, 10, day, hour, minute).toISOString();

beforeEach(() => window.history.replaceState(null, "", "/"));
afterEach(() => vi.restoreAllMocks());

describe("rotas", () => {
  it("lê a lista, o início e as abas de um comedouro", () => {
    expect(parseRoute("/")).toEqual({ name: "comedouros" });
    expect(parseRoute("/comedouros/f1")).toEqual({
      name: "comedouro",
      id: "f1",
      tab: "inicio",
    });
    expect(parseRoute("/comedouros/f1/agenda")).toEqual({
      name: "comedouro",
      id: "f1",
      tab: "agenda",
    });
  });

  it("uma aba desconhecida vira o início; um caminho desconhecido, a lista", () => {
    expect(parseRoute("/comedouros/f1/nada")).toMatchObject({ tab: "inicio" });
    expect(parseRoute("/qualquer")).toEqual({ name: "comedouros" });
  });

  it("monta o caminho de volta", () => {
    expect(feederPath("f1")).toBe("/comedouros/f1");
    expect(feederPath("f1", "historico")).toBe("/comedouros/f1/historico");
  });
});

describe("estado no dashboard", () => {
  it("offline é problema; o aviso mais grave aparece pelo nome; o resto, tudo certo", () => {
    expect(
      feederState({ ...cozinha, online: false, alertas: [alerta("offline")] }),
    ).toEqual({ tone: "bad", text: "Offline" });
    expect(
      feederState({ ...cozinha, alertas: [alerta("garrafa_baixa")] }),
    ).toEqual({ tone: "warn", text: "Ração acabando" });
    expect(
      feederState({
        ...cozinha,
        alertas: [alerta("reiniciou"), alerta("sensor_sem_leitura")],
      }),
    ).toEqual({ tone: "bad", text: "Sensor sem leitura e mais 1 aviso" });
    expect(feederState(cozinha)).toEqual({ tone: "ok", text: "Tudo certo" });
  });

  it("a porção que não saiu é problema, mesmo sem o aviso ter chegado", () => {
    expect(feederState({ ...cozinha, estado: "vazio" })).toEqual({
      tone: "bad",
      text: "A porção não saiu",
    });
  });

  it("pausado, sem outro problema: aviso com o dia em que volta", () => {
    expect(
      feederState({ ...cozinha, pausa: { ate: "2026-11-20" } }, now),
    ).toEqual({ tone: "warn", text: "Agenda pausada até 20/11" });
  });

  it("aparelho que ainda não pareou: aviso, antes de tudo", () => {
    expect(
      feederState({
        ...cozinha,
        tipo: "aparelho",
        pareado: false,
        online: false,
      }),
    ).toEqual({ tone: "warn", text: "Esperando pareamento" });
  });
});

describe("detalhes no dashboard", () => {
  it("última e próxima refeição, e para quantos dias dá a ração", () => {
    expect(
      feederDetails(
        {
          ...cozinha,
          ultimaRefeicao: {
            hora: at(10, 12, 30),
            porcoes: 2,
            gramas: 12,
            origem: "agenda",
          },
          proximaRefeicao: { hora: "18:00", porcoes: 3, amanha: false },
          garrafa: { percentual: 63, diasRestantes: 9 },
        },
        now,
      ),
    ).toEqual(["Serviu às 12:30 · Próxima às 18:00", "Ração para 9 dias"]);
  });

  it("sem previsão, mostra o nível; com menos de 1 dia, diz isso", () => {
    expect(
      feederDetails(
        { ...cozinha, garrafa: { percentual: 63, diasRestantes: null } },
        now,
      ),
    ).toEqual(["Garrafa com 63%"]);
    expect(
      feederDetails(
        { ...cozinha, garrafa: { percentual: 5, diasRestantes: 0 } },
        now,
      ),
    ).toEqual(["Ração para menos de 1 dia"]);
  });

  it("pausado com outro aviso na frente: a pausa aparece nos detalhes", () => {
    const paused = {
      ...cozinha,
      alertas: [alerta("garrafa_baixa")],
      pausa: { ate: null },
      proximaRefeicao: { hora: "18:00", porcoes: 3, amanha: false },
    };

    expect(feederDetails(paused, now)).toEqual([
      "Agenda pausada até você religar",
    ]);
    expect(feederDetails({ ...paused, alertas: [] }, now)).toEqual([]);
  });

  it("aparelho esperando o pareamento: diz onde está o código", () => {
    expect(
      feederDetails({ ...cozinha, tipo: "aparelho", pareado: false }, now),
    ).toEqual(["Toque para ver o código de pareamento."]);
  });

  it("bySeverity: problema, depois aviso, depois tudo certo, sem trocar a ordem dentro de cada um", () => {
    const sala = { ...cozinha, id: "f2", alertas: [alerta("garrafa_baixa")] };
    const quarto = { ...cozinha, id: "f3", online: false };
    const varanda = { ...cozinha, id: "f4" };

    expect(
      bySeverity([cozinha, sala, quarto, varanda], now).map((f) => f.id),
    ).toEqual(["f3", "f2", "f1", "f4"]);
  });
});

describe("FeedersPage", () => {
  it("o que tem problema aparece primeiro", async () => {
    vi.spyOn(api, "feeders").mockResolvedValue({
      aparelhoDisponivel: false,
      comedouros: [
        cozinha,
        { ...cozinha, id: "f2", apelido: "Sala", online: false },
      ],
    });
    render(<FeedersPage user={ana} />);

    const buttons = await screen.findAllByRole("button", {
      name: /Cozinha|Sala/,
    });
    expect(buttons.map((b) => b.textContent)).toEqual([
      expect.stringContaining("Sala"),
      expect.stringContaining("Cozinha"),
    ]);
  });

  it("com outro comedouro na conta, dá para criar já copiando a agenda dele", async () => {
    vi.spyOn(api, "feeders").mockResolvedValue({
      aparelhoDisponivel: true,
      comedouros: [cozinha],
    });
    const create = vi.spyOn(api, "createFeeder").mockResolvedValue({
      comedouro: { ...cozinha, id: "f2", apelido: "Sala" },
      codigo: null,
    });
    render(<FeedersPage user={ana} />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Adicionar comedouro" }),
    );
    await userEvent.type(screen.getByLabelText(/Apelido/), "Sala");
    await userEvent.selectOptions(
      screen.getByLabelText(/^Agenda/),
      "Copiar de Cozinha",
    );
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(create).toHaveBeenCalledWith("Sala", "aparelho", "f1");
  });

  it("lista os comedouros, e tocar num deles abre as telas dele", async () => {
    vi.spyOn(api, "feeders").mockResolvedValue({
      aparelhoDisponivel: false,
      comedouros: [cozinha],
    });
    render(<FeedersPage user={ana} />);

    await userEvent.click(
      await screen.findByRole("button", { name: /Cozinha/ }),
    );

    expect(window.location.pathname).toBe("/comedouros/f1");
  });

  it("sem comedouros, já mostra o formulário; sem broker, 'aparelho' fica indisponível", async () => {
    vi.spyOn(api, "feeders").mockResolvedValue({
      aparelhoDisponivel: false,
      comedouros: [],
    });
    render(<FeedersPage user={ana} />);

    const aparelho = await screen.findByRole("radio", {
      name: /Tenho um aparelho/,
    });
    expect(aparelho).toBeDisabled();
    expect(
      screen.getByText("Este servidor ainda não tem broker MQTT."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: /Experimentar sem aparelho/ }),
    ).toBeChecked();
  });

  it("criar um simulado leva direto para ele", async () => {
    vi.spyOn(api, "feeders").mockResolvedValue({
      aparelhoDisponivel: false,
      comedouros: [],
    });
    const create = vi
      .spyOn(api, "createFeeder")
      .mockResolvedValue({ comedouro: cozinha, codigo: null });
    render(<FeedersPage user={ana} />);

    await userEvent.type(await screen.findByLabelText(/Apelido/), "Cozinha");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(create).toHaveBeenCalledWith("Cozinha", "simulado");
    expect(window.location.pathname).toBe("/comedouros/f1");
  });

  it("criar um aparelho leva para a tela dele, onde está o código", async () => {
    vi.spyOn(api, "feeders").mockResolvedValue({
      aparelhoDisponivel: true,
      comedouros: [],
    });
    const create = vi.spyOn(api, "createFeeder").mockResolvedValue({
      comedouro: {
        ...cozinha,
        apelido: "Sala",
        tipo: "aparelho",
        pareado: false,
      },
      codigo: { codigo: "482913", expiraEm: "2026-11-16T12:10:00.000Z" },
    });
    render(<FeedersPage user={ana} />);

    await userEvent.type(await screen.findByLabelText(/Apelido/), "Sala");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(create).toHaveBeenCalledWith("Sala", "aparelho");
    expect(window.location.pathname).toBe("/comedouros/f1");
  });

  it("apelido recusado: o erro aparece embaixo do campo", async () => {
    vi.spyOn(api, "feeders").mockResolvedValue({
      aparelhoDisponivel: false,
      comedouros: [],
    });
    vi.spyOn(api, "createFeeder").mockRejectedValue(
      new ApiError(422, "apelido_invalido"),
    );
    render(<FeedersPage user={ana} />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Adicionar" }),
    );

    expect(
      await screen.findByText("O apelido precisa ter de 1 a 30 letras."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Apelido/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});

describe("remover comedouro", () => {
  it("pede confirmação, remove e volta para a lista", async () => {
    window.history.replaceState(null, "", "/comedouros/f1/ajustes");
    const remove = vi.spyOn(api, "removeFeeder").mockResolvedValue(null);
    render(<RemoveFeeder feederId="f1" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Remover este comedouro" }),
    );
    expect(remove).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    expect(remove).toHaveBeenCalledWith("f1");
    expect(window.location.pathname).toBe("/");
  });

  it("a confirmação é uma janela por cima da tela, com o foco em Cancelar", async () => {
    render(<RemoveFeeder feederId="f1" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Remover este comedouro" }),
    );

    const dialog = screen.getByRole("alertdialog", {
      name: "Remover este comedouro?",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it("Esc ou tocar fora fecham a janela sem remover", async () => {
    const remove = vi.spyOn(api, "removeFeeder").mockResolvedValue(null);
    render(<RemoveFeeder feederId="f1" />);
    const open = () =>
      userEvent.click(
        screen.getByRole("button", { name: "Remover este comedouro" }),
      );

    await open();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    await open();
    const backdrop = screen.getByRole("alertdialog").parentElement;
    if (!backdrop) throw new Error("sem fundo");
    await userEvent.click(backdrop);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    expect(remove).not.toHaveBeenCalled();
  });

  it("se a remoção falhar, o motivo aparece dentro da janela", async () => {
    vi.spyOn(api, "removeFeeder").mockRejectedValue(
      new ApiError(0, "sem_conexao"),
    );
    render(<RemoveFeeder feederId="f1" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Remover este comedouro" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Sem conexão com o servidor.");
  });

  it("cancelar não remove nada", async () => {
    const remove = vi.spyOn(api, "removeFeeder").mockResolvedValue(null);
    render(<RemoveFeeder feederId="f1" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Remover este comedouro" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(remove).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Remover este comedouro" }),
    ).toBeInTheDocument();
  });
});
