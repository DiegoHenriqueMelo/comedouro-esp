import { useState } from "react";
import { api, type FeederKind, type FeederSummary, type User } from "../api";
import { useAction, useLoad } from "../hooks";
import {
  bySeverity,
  feederDetails,
  feederState,
  fieldFor,
  messageFor,
  petLine,
} from "../messages";
import { feederPath, navigate, petPath } from "../router";
import {
  Card,
  FeedbackLine,
  Field,
  Icon,
  LoadError,
  Loading,
  StateLine,
} from "../ui";
import { Account, Notifications } from "./AccountCards";
import { PetAvatar } from "./PetPage";

// A primeira tela depois do login: o dashboard dos comedouros da conta, o que tem problema primeiro.
// Tocar num deles abre as telas dele.
export function FeedersPage(props: { user: User }) {
  const feeders = useLoad(api.feeders, 5000);
  const [adding, setAdding] = useState(false);

  if (feeders.loading) return <Loading />;
  if (!feeders.data) {
    return (
      <LoadError
        message={messageFor(feeders.error)}
        onRetry={() => void feeders.reload()}
      />
    );
  }

  const { comedouros, aparelhoDisponivel } = feeders.data;
  const empty = comedouros.length === 0;

  return (
    <>
      <header className="page-header">
        <h1>Comedouros</h1>
      </header>

      {empty && !adding && (
        <p className="legend">
          Nenhum comedouro ainda. Adicione o seu, ou experimente um simulado,
          sem aparelho.
        </p>
      )}

      {!empty && (
        <Card>
          <ul className="list">
            {bySeverity(comedouros).map((c) => (
              <FeederItem key={c.id} feeder={c} />
            ))}
          </ul>
        </Card>
      )}

      {adding || empty ? (
        <AddFeeder
          others={comedouros}
          hasSimulated={comedouros.some((c) => c.tipo === "simulado")}
          hardware={aparelhoDisponivel}
          cancelable={!empty}
          onCancel={() => setAdding(false)}
          onCreated={async (result) => {
            setAdding(false);
            // Um aparelho abre na tela do código de pareamento; um simulado, já funcionando.
            navigate(feederPath(result.comedouro.id));
          }}
        />
      ) : (
        <button
          type="button"
          className="button"
          onClick={() => setAdding(true)}
        >
          Adicionar comedouro
        </button>
      )}

      <Pets />
      <Notifications />
      <Account user={props.user} />
    </>
  );
}

// Os pets da conta: só cadastro, sem ligação com os comedouros (D5).
function Pets() {
  const pets = useLoad(api.pets);

  return (
    <Card title="Pets">
      {pets.loading && <Loading />}
      {!pets.loading && !pets.data && (
        <LoadError
          message={messageFor(pets.error)}
          onRetry={() => void pets.reload()}
        />
      )}
      {pets.data?.length === 0 && (
        <p className="legend">Nenhum pet cadastrado.</p>
      )}
      {pets.data && pets.data.length > 0 && (
        <ul className="list">
          {pets.data.map((pet) => (
            <li key={pet.id} className="list-item">
              <button
                type="button"
                className="feeder-item"
                onClick={() => navigate(petPath(pet.id))}
              >
                <PetAvatar name={pet.nome} src={pet.foto} />
                <span className="list-text">
                  <span className="feeder-name">{pet.nome}</span>
                  <span className="legend">{petLine(pet)}</span>
                </span>
                <Icon name="seguir" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="button"
        onClick={() => navigate(petPath(null))}
      >
        Adicionar pet
      </button>
    </Card>
  );
}

// Um comedouro no dashboard: o apelido, a coisa mais grave e, embaixo, refeições e ração.
function FeederItem(props: { feeder: FeederSummary }) {
  const { feeder } = props;
  const state = feederState(feeder);
  return (
    <li className="list-item">
      <button
        type="button"
        className="feeder-item"
        onClick={() => navigate(feederPath(feeder.id))}
      >
        <span className="list-text">
          <span className="feeder-name">{feeder.apelido}</span>
          <StateLine tone={state.tone}>{state.text}</StateLine>
          {feederDetails(feeder).map((line) => (
            <span key={line} className="legend">
              {line}
            </span>
          ))}
          {feeder.tipo === "simulado" && (
            <span className="legend">Simulado</span>
          )}
        </span>
        <Icon name="seguir" />
      </button>
    </li>
  );
}

const KINDS: { kind: FeederKind; label: string; hint: string }[] = [
  {
    kind: "aparelho",
    label: "Tenho um aparelho",
    hint: "O app mostra um código de 6 dígitos para digitar no comedouro.",
  },
  {
    kind: "simulado",
    label: "Experimentar sem aparelho",
    hint: "Um comedouro de mentira, que roda dentro do servidor.",
  },
];

function AddFeeder(props: {
  others: FeederSummary[];
  hasSimulated: boolean;
  hardware: boolean;
  cancelable: boolean;
  onCancel: () => void;
  onCreated: (result: { comedouro: FeederSummary }) => Promise<void>;
}) {
  const [apelido, setApelido] = useState("");
  const [kind, setKind] = useState<FeederKind>(
    props.hardware ? "aparelho" : "simulado",
  );
  // "" é começar com a agenda vazia; um id copia a agenda e os limites daquele comedouro (D20).
  const [copyFrom, setCopyFrom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const action = useAction();

  const unavailable = (k: FeederKind) =>
    k === "aparelho"
      ? props.hardware
        ? null
        : "Este servidor ainda não tem broker MQTT."
      : props.hasSimulated
        ? "Você já tem um comedouro simulado."
        : null;

  const create = async () => {
    setError(null);
    let failure: unknown = null;
    let result: Awaited<ReturnType<typeof api.createFeeder>> | null = null;
    const ok = await action.run(
      async () => {
        try {
          result = copyFrom
            ? await api.createFeeder(apelido, kind, copyFrom)
            : await api.createFeeder(apelido, kind);
        } catch (err) {
          failure = err;
          throw err;
        }
      },
      { ok: "Comedouro adicionado.", error: (err) => messageFor(err) },
    );
    if (ok && result) {
      await props.onCreated(result);
    } else if (fieldFor(failure) === "apelido") {
      setError(messageFor(failure));
      action.setFeedback(null);
    }
  };

  return (
    <Card title="Adicionar comedouro">
      <Field
        label="Apelido"
        hint="Como você chama este comedouro: “Cozinha”, “Sala”."
        error={error}
      >
        <input
          className="input"
          autoComplete="off"
          maxLength={30}
          aria-invalid={error !== null}
          value={apelido}
          onChange={(e) => {
            setApelido(e.target.value);
            setError(null);
          }}
        />
      </Field>

      <fieldset className="choices">
        <legend className="field-label">Tipo</legend>
        {KINDS.map((k) => {
          const reason = unavailable(k.kind);
          return (
            <label
              key={k.kind}
              className={reason ? "choice choice-off" : "choice"}
            >
              <input
                type="radio"
                name="tipo"
                value={k.kind}
                checked={kind === k.kind}
                disabled={reason !== null}
                onChange={() => setKind(k.kind)}
              />
              <span className="list-text">
                <span>{k.label}</span>
                <span className="field-hint">{reason ?? k.hint}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      {props.others.length > 0 && (
        <Field
          label="Agenda"
          hint="Copiar traz os horários e os limites. A calibração é de cada aparelho."
        >
          <select
            className="input"
            value={copyFrom}
            onChange={(e) => setCopyFrom(e.target.value)}
          >
            <option value="">Começar vazia</option>
            {props.others.map((f) => (
              <option key={f.id} value={f.id}>
                Copiar de {f.apelido}
              </option>
            ))}
          </select>
        </Field>
      )}

      <FeedbackLine feedback={action.feedback} />
      <div className="inline">
        <button
          type="button"
          className="button button-primary"
          disabled={action.busy || unavailable(kind) !== null}
          onClick={() => void create()}
        >
          {action.busy ? "Adicionando…" : "Adicionar"}
        </button>
        {props.cancelable && (
          <button
            type="button"
            className="button button-quiet"
            disabled={action.busy}
            onClick={props.onCancel}
          >
            Cancelar
          </button>
        )}
      </div>
    </Card>
  );
}
