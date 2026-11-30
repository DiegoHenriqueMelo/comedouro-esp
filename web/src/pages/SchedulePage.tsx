import { useEffect, useState } from "react";
import {
  ApiError,
  api,
  type FeederSummary,
  type Pause,
  type ScheduleItem,
} from "../api";
import { useAction, useLoad } from "../hooks";
import {
  activePortions,
  fieldFor,
  localDay,
  messageFor,
  pauseUntil,
} from "../messages";
import {
  Card,
  ConfirmDialog,
  FeedbackLine,
  Field,
  LoadError,
  Loading,
  Notice,
  Stepper,
} from "../ui";

const MAX_MEALS = 8;

// Um horário que ainda não está na agenda, para a refeição nova não nascer repetida.
export function freeTime(agenda: ScheduleItem[]): string {
  const used = new Set(agenda.map((m) => m.hora));
  for (const hour of [7, 12, 18, 21, 9, 15, 6, 23, 10, 14, 16, 20]) {
    const hora = `${String(hour).padStart(2, "0")}:00`;
    if (!used.has(hora)) return hora;
  }
  return "00:00";
}

export function SchedulePage(props: { feederId: string }) {
  const saved = useLoad(() => api.schedules(props.feederId));
  const config = useLoad(() => api.config(props.feederId));
  // Os outros comedouros da conta, para "Copiar de outro comedouro" (D20).
  const feeders = useLoad(api.feeders);
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [dirty, setDirty] = useState(false);
  const action = useAction();

  useEffect(() => {
    if (saved.data && !dirty) setItems(saved.data.agenda);
  }, [saved.data, dirty]);

  if (saved.loading) return <Loading />;
  if (!saved.data) {
    return (
      <LoadError
        message={messageFor(saved.error)}
        onRetry={() => void saved.reload()}
      />
    );
  }

  const change = (next: ScheduleItem[]) => {
    setItems(next);
    setDirty(true);
    action.setFeedback(null);
  };
  const update = (index: number, patch: Partial<ScheduleItem>) =>
    change(items.map((m, i) => (i === index ? { ...m, ...patch } : m)));

  const save = async () => {
    const ok = await action.run(
      async () => {
        const result = await api.saveSchedules(props.feederId, items);
        setItems(result.agenda);
      },
      {
        ok: "Agenda salva.",
        // O servidor diz quais horários causaram o problema: mostra junto.
        error: (err) =>
          err instanceof ApiError && err.detalhe && err.status === 422
            ? `${messageFor(err)} (${err.detalhe})`
            : messageFor(err),
      },
    );
    if (ok) {
      setDirty(false);
      await saved.reload();
    }
  };

  const limit = config.data?.config.limiteDiarioPorcoes;
  const total = activePortions(items);
  const full = items.length >= MAX_MEALS;
  const pausa = saved.data.pausa;
  const others = (feeders.data?.comedouros ?? []).filter(
    (f) => f.id !== props.feederId,
  );

  return (
    <>
      <header className="page-header">
        <h1>Agenda</h1>
      </header>

      {pausa && (
        <PausedNotice
          feederId={props.feederId}
          pausa={pausa}
          onResumed={saved.reload}
        />
      )}

      <p>
        As refeições se repetem todos os dias.
        {limit !== undefined &&
          ` As ativas somam ${total} de ${limit} porções do limite diário.`}
      </p>

      {items.length === 0 && (
        <p className="legend">Nenhuma refeição agendada.</p>
      )}

      {items.map((meal, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a lista é editada no lugar e não é reordenada
        <Card key={index} className={meal.ativo ? "" : "meal-off"}>
          <div className="row">
            <input
              type="time"
              className="input input-time"
              aria-label={`Horário da refeição ${index + 1}`}
              value={meal.hora}
              onChange={(e) => update(index, { hora: e.target.value })}
            />
            <div className="row">
              <Stepper
                value={meal.porcoes}
                min={1}
                max={10}
                onChange={(porcoes) => update(index, { porcoes })}
                label={`Porções da refeição ${index + 1}`}
              />
              <span className="legend">
                {meal.porcoes === 1 ? "porção" : "porções"}
              </span>
            </div>
          </div>
          <div className="row">
            <label className="switch">
              <input
                type="checkbox"
                checked={meal.ativo}
                onChange={(e) => update(index, { ativo: e.target.checked })}
              />
              <span>{meal.ativo ? "Ativa" : "Desativada"}</span>
            </label>
            <button
              type="button"
              className="button button-quiet"
              onClick={() => change(items.filter((_, i) => i !== index))}
            >
              Remover
            </button>
          </div>
        </Card>
      ))}

      <button
        type="button"
        className="button"
        disabled={full}
        onClick={() =>
          change([...items, { hora: freeTime(items), porcoes: 1, ativo: true }])
        }
      >
        {full ? "A agenda aceita até 8 refeições" : "Adicionar refeição"}
      </button>

      <FeedbackLine feedback={action.feedback} />
      <button
        type="button"
        className="button button-primary"
        disabled={!dirty || action.busy}
        onClick={() => void save()}
      >
        {action.busy ? "Salvando…" : "Salvar agenda"}
      </button>

      {!pausa && (
        <PauseCard feederId={props.feederId} onPaused={saved.reload} />
      )}
      {others.length > 0 && (
        <CopyCard
          feederId={props.feederId}
          others={others}
          dirty={dirty}
          onCopied={async () => {
            setDirty(false);
            await Promise.all([saved.reload(), config.reload()]);
          }}
        />
      )}
    </>
  );
}

// Pausada, a pausa é a primeira coisa da tela (guia, seção 6): o aviso, com o botão de religar.
function PausedNotice(props: {
  feederId: string;
  pausa: Pause;
  onResumed: () => Promise<void>;
}) {
  const action = useAction();

  const resume = async () => {
    const ok = await action.run(() => api.resumeSchedule(props.feederId), {
      ok: "Agenda religada.",
      error: (err) => messageFor(err),
    });
    if (ok) await props.onResumed();
  };

  return (
    <>
      <Notice
        tone="warn"
        title={`Agenda pausada ${pauseUntil(props.pausa)}`}
        action={
          <button
            type="button"
            className="button"
            disabled={action.busy}
            onClick={() => void resume()}
          >
            {action.busy ? "Religando…" : "Religar agenda"}
          </button>
        }
      >
        Nenhuma refeição sai pela agenda. O “Servir agora” continua funcionando.
      </Notice>
      <FeedbackLine feedback={action.feedback} />
    </>
  );
}

type PauseMode = "religar" | "dia";

const PAUSE_MODES: { mode: PauseMode; label: string }[] = [
  { mode: "religar", label: "Até eu religar" },
  { mode: "dia", label: "Até um dia" },
];

// D19: a agenda para; o "Servir agora" continua.
function PauseCard(props: { feederId: string; onPaused: () => Promise<void> }) {
  const [mode, setMode] = useState<PauseMode>("religar");
  const [day, setDay] = useState("");
  const [error, setError] = useState<string | null>(null);
  const action = useAction();

  const pause = async () => {
    setError(null);
    if (mode === "dia" && !day) {
      setError("Escolha o dia.");
      return;
    }
    let failure: unknown = null;
    const ok = await action.run(
      async () => {
        try {
          await api.pauseSchedule(props.feederId, mode === "dia" ? day : null);
        } catch (err) {
          failure = err;
          throw err;
        }
      },
      { ok: "Agenda pausada.", error: (err) => messageFor(err) },
    );
    if (ok) {
      await props.onPaused();
    } else if (fieldFor(failure) === "ate") {
      setError(messageFor(failure));
      action.setFeedback(null);
    }
  };

  return (
    <Card title="Pausar a agenda">
      <p className="legend">
        Para uma viagem ou uma dieta: a agenda para de servir, e o “Servir
        agora” continua funcionando.
      </p>
      <fieldset className="choices">
        <legend className="visually-hidden">Até quando</legend>
        {PAUSE_MODES.map((m) => (
          <label key={m.mode} className="choice">
            <input
              type="radio"
              name="pausa"
              value={m.mode}
              checked={mode === m.mode}
              onChange={() => {
                setMode(m.mode);
                setError(null);
              }}
            />
            <span>{m.label}</span>
          </label>
        ))}
      </fieldset>
      {mode === "dia" && (
        <Field
          label="Até o dia"
          hint="A agenda volta a servir no dia seguinte."
          error={error}
        >
          <input
            type="date"
            className="input"
            min={localDay(new Date())}
            aria-invalid={error !== null}
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              setError(null);
            }}
          />
        </Field>
      )}
      <FeedbackLine feedback={action.feedback} />
      <button
        type="button"
        className="button"
        disabled={action.busy}
        onClick={() => void pause()}
      >
        {action.busy ? "Pausando…" : "Pausar agenda"}
      </button>
    </Card>
  );
}

// D20: a agenda e os limites de outro comedouro da conta. A calibração fica.
function CopyCard(props: {
  feederId: string;
  others: FeederSummary[];
  dirty: boolean;
  onCopied: () => Promise<void>;
}) {
  const [sourceId, setSourceId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const action = useAction();
  const source =
    props.others.find((f) => f.id === sourceId) ?? props.others[0] ?? null;

  const copy = async () => {
    if (!source) return;
    const ok = await action.run(
      () => api.copySchedule(props.feederId, source.id),
      {
        ok: `Agenda copiada de ${source.apelido}.`,
        error: (err) => messageFor(err),
      },
    );
    if (ok) {
      setConfirming(false);
      await props.onCopied();
    }
  };

  return (
    <Card title="Copiar de outro comedouro">
      <Field
        label="Copiar de"
        hint="Traz os horários e os limites (diário, intervalo e tigela). A calibração continua a mesma."
      >
        <select
          className="input"
          value={source?.id ?? ""}
          onChange={(e) => setSourceId(e.target.value)}
        >
          {props.others.map((f) => (
            <option key={f.id} value={f.id}>
              {f.apelido}
            </option>
          ))}
        </select>
      </Field>
      {!confirming && <FeedbackLine feedback={action.feedback} />}
      <button
        type="button"
        className="button"
        onClick={() => {
          action.setFeedback(null);
          setConfirming(true);
        }}
      >
        Copiar agenda
      </button>
      {confirming && source && (
        <ConfirmDialog
          title={`Copiar a agenda de ${source.apelido}?`}
          confirmLabel="Copiar"
          busyLabel="Copiando…"
          busy={action.busy}
          feedback={action.feedback}
          onConfirm={() => void copy()}
          onCancel={() => setConfirming(false)}
        >
          Os horários e os limites deste comedouro serão trocados pelos de{" "}
          {source.apelido}.
          {props.dirty && " As mudanças que você não salvou se perdem."}
        </ConfirmDialog>
      )}
    </Card>
  );
}
