# Comedouro — Roteiro do App Flutter (do PWA para Android)

> A interface do comedouro deixa de ser o PWA (`web/`, React) e passa a ser um app Android em Flutter (`app/`), com **as mesmas funções, as mesmas telas e a mesma identidade** do [UI-UX.md](UI-UX.md). As decisões vieram de um grill em 04/12/2026.
> Continua o [ROTEIRO-PRODUTO.md](ROTEIRO-PRODUTO.md): a P7 (deploy) é antecipada para dentro deste roteiro; a sobra da P5 e a P6 vêm depois, já no app.
> **Formato:** o Claude implementa tudo (servidor, app, CI, deploy e releases), com testes, uma etapa por vez, no **outro PC** (o que tem Flutter), rodando `/goal`. Antes disso, você faz a seção 4.
>
> **Progresso (04/12/2026):** roteiro escrito. Nenhuma etapa começou.

---

## 1. O que muda, e o que não muda

**Muda:**
- O `web/` sai inteiro no começo. O código dele fica guardado na tag `pwa-final`, para consulta durante a migração (`git show pwa-final:web/src/pages/HomePage.tsx`).
- O app vive em `app/`, ao lado de `server/` e `firmware/`.
- A sessão deixa de ser cookie e vira **token Bearer**, guardado no Keystore do Android.
- As notificações deixam de ser Web Push (VAPID) e passam a ser **Firebase Cloud Messaging (FCM)**.
- O servidor deixa de servir arquivos estáticos: passa a ser só a API `/v1` e o broker MQTT.
- O repositório ganha **CI, releases com o APK e deploy automático** na VPS.
- A P7 (VPS, HTTPS, MQTT com TLS) acontece **antes** da primeira release do app.

**Não muda:**
- O domínio, as regras R1–R14 do [glossário](glossario.md), a API `/v1` (fora sessão e push) e o [protocolo MQTT](protocolo-mqtt.md) (fora o TLS da P7).
- Os textos, a hierarquia "está tudo bem? → ação → números", as 3 cores de estado, as 12 proibições e o tom do [UI-UX.md](UI-UX.md).
- O firmware continua seu, com mentoria.

---

## 2. Decisões do grill (04/12/2026)

| # | Decisão | Escolha |
|---|---|---|
| F1 | Destino do PWA | **Remover já**, no começo da migração. A tag `pwa-final` guarda o código |
| F2 | Plataforma | **Só Android**, testado por APK no seu celular |
| F3 | Quem escreve | **O Claude implementa**, com testes, como no servidor |
| F4 | Onde fica | Pasta **`app/`** no `comedouro-esp` |
| F5 | Máquina | **O outro PC**, que tem Flutter e Android SDK, via `/goal` |
| F6 | Sessão | **Token Bearer** no armazenamento seguro do Android. O cookie e a defesa de CSRF saem do servidor |
| F7 | Notificações | **FCM** (Firebase). O web-push e as chaves VAPID saem |
| F8 | Endereço do servidor | **Definido no build** (`--dart-define=API_URL=…`). Debug: http para o seu PC. Release: https da VPS |
| F9 | Fidelidade | **Mesma identidade, jeito Android**: componentes próprios com os tokens do UI-UX, e comportamento nativo onde o Android espera (voltar do sistema, seletor de hora e data, teclado numérico, puxar para atualizar) |
| F10 | Ordem | **Agora**, com paridade do que existe (P1–P5). P6 e a sobra da P5 depois, já no app |
| F11 | Prova de paridade | **Testes portados** (rastreio um a um, seção 10) **+ roteiro manual no APK** (seção 9) |
| F12 | Distribuição | **GitHub Releases**: a CI gera o APK assinado e o anexa à release. Boas práticas de branch, commit, release e CI (seção 5) |
| F13 | Branches | **GitFlow enxuto**: `main` (lançado), `develop` (integração) e branches curtas por etapa |
| F14 | Merge | **O Claude faz tudo**: merge dos PRs na `develop`, PR para a `main`, tag e release |
| F15 | Releases | **Pré-release por marco** (v0.1.0, v0.2.0, v0.3.0) e **v1.0.0** quando a paridade fechar |
| F16 | Servidor das releases | **P7 antecipada**: todo APK de release aponta para a VPS |
| F17 | VPS | **A do Zézim**, num compose separado, com endereço **DuckDNS** |
| F18 | Deploy | **A CI publica e implanta na tag**: imagem no GitHub Container Registry, SSH na VPS, `docker compose pull && up -d` |
| F19 | Pré-requisitos | **Checklist antes do `/goal`** (seção 4). O `/goal` confere tudo antes de começar |
| F20 | Pacote | **`io.github.diegohenriquemelo.comedouro`**, nome na tela "Comedouro" |

**Uma regra que junta a F11 e a F14:** o `/goal` termina publicando a **`v1.0.0-rc.1`**. A `v1.0.0` sai depois que você passar o roteiro manual (seção 9) no celular e disser "pode lançar". Um teste automático não substitui você usando o app.

---

## 3. Padrões que o Claude escolheu (mude se discordar)

A numeração continua a do [ROTEIRO-PRODUTO.md](ROTEIRO-PRODUTO.md) (D13–D21).

| # | Padrão |
|---|---|
| D22 | **Estado sem biblioteca.** Duas peças espelham os hooks do PWA: `Loadable<T>` (`useLoad`: carrega, recarrega de tempos em tempos e para com o app em segundo plano) e `ActionRunner` (`useAction`: botão ocupado + mensagem de resultado), ambos `ChangeNotifier`. A API é uma interface (`ApiClient`); os testes usam um fake escrito à mão |
| D23 | **Navegação com `go_router`**, com as mesmas rotas do `router.ts` (`/`, `/comedouros/:id[/:aba]`, `/pets/novo`, `/pets/:id`). O voltar do sistema faz o mesmo que "‹ Comedouros" e "‹ Voltar". Sem deep link de fora |
| D24 | **Atualização igual à do PWA:** lista 5 s, início 3 s, ajustes 5 s, histórico 10 s, só com o app em primeiro plano. Mais "puxar para atualizar" na lista, no início e no histórico |
| D25 | **Figtree embutida** em `app/assets/fonts/` (com a licença OFL), nunca baixada em tempo de execução |
| D26 | **Os mesmos ícones de linha** do `ui.tsx`, como SVG, desenhados com `flutter_svg` |
| D27 | **Sempre claro**, mesmo com o celular no modo escuro. Respeita o tamanho de fonte do sistema (UI-UX, seção 8) |
| D28 | **Seletores nativos** (hora em 24 h, data) com as cores da marca. Campos numéricos com teclado decimal que aceita vírgula (mesmo `parseNumber`) |
| D29 | **Foto do pet:** câmera ou galeria; reduzida no app para 512 px no lado maior, JPEG ≤ 140 KB, fundo branco (mesma D13) |
| D30 | **Notificação:** canal "Avisos do comedouro"; aparece também com o app aberto (como fazia o service worker); o mesmo aviso substitui o anterior (tag = título); tocar abre o app na lista de comedouros. A permissão do Android 13+ só é pedida ao tocar "Ativar neste aparelho" |
| D31 | **minSdk 24** (Android 7). targetSdk e compileSdk: os da versão estável do Flutter |
| D32 | **Versão:** tag `vX.Y.Z` (SemVer) ou `vX.Y.Z-rc.N`. `versionName` = `X.Y.Z[-rc.N]`; `versionCode` = `X·1000000 + Y·10000 + Z·100 + (N num rc, 99 na final)`. Assim `1.0.0-rc.1` (1000001) é atualizado por `1.0.0` (1000099) sem desinstalar |
| D33 | **Merge commit** (`gh pr merge --merge --delete-branch`), não squash: preserva os commits `feat(server)` e `feat(app)` separados, como o repo já faz. Depois de cada release, a `main` volta para a `develop` |
| D34 | **TLS na VPS com Traefik:** termina o HTTPS (443) e o MQTT (8883) com o mesmo certificado Let's Encrypt, pelo desafio DNS do DuckDNS (sem depender da porta 80). O Node e o broker continuam sem TLS dentro da rede do Docker. **Se as portas 80/443/8883 já forem do Zézim, o `/goal` para e pergunta** |
| D35 | **Backup:** `mongodump` diário na VPS, guardando 7 dias. A cópia fora da VPS fica como pendência sua (seção 12) |
| D36 | **Nada de segredo no git** (o repo é público): keystore, `google-services.json`, conta de serviço do Firebase, chave SSH e `.env` de produção ficam fora. A CI recebe por GitHub Secrets; a VPS guarda o próprio `.env` |
| D37 | **Rotas de push novas:** `GET /v1/push/opcoes` → `{ ativo }`; `POST /v1/push/dispositivos` e `DELETE /v1/push/dispositivos` com `{ token }`; `POST /v1/push/test` continua. Token que o FCM recusa (não registrado) é apagado |
| D38 | **Sessão:** `POST /v1/sessao` e `POST /v1/sessao/dev` devolvem `{ usuario, token }`; o app manda `Authorization: Bearer <token>`; `DELETE /v1/sessao` usa o mesmo cabeçalho. O `AuthService` não muda: hash SHA-256 no Mongo e 30 dias renovados a cada uso |
| D39 | **Login Google no Android:** `google_sign_in` com `serverClientId` = o `GOOGLE_CLIENT_ID` (cliente Web) que o app lê de `GET /v1/sessao/opcoes`. O ID token chega com a mesma audiência de hoje, e o verificador do servidor não muda |
| D40 | **Qualidade:** `flutter_lints`, `dart format` e `flutter analyze` sem aviso, na CI |

---

## 4. Antes do `/goal`: o que só você faz

O `/goal` começa conferindo cada item abaixo e **para** se faltar algum. Guarde os arquivos numa pasta **fora do repositório** no outro PC, por exemplo `~/comedouro-segredos/`.

### 4.1 Ferramentas no outro PC
- [ ] `flutter doctor` sem erro em Flutter, Android toolchain e Android Studio (ou só o SDK)
- [ ] `gh auth status` logado na sua conta, com permissão no `DiegoHenriqueMelo/comedouro-esp`
- [ ] Node 24, pnpm e Docker, como neste PC

### 4.2 Chave de assinatura do APK (keystore)
- [ ] Gerar uma vez:
  ```
  keytool -genkeypair -v -keystore ~/comedouro-segredos/upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias comedouro
  ```
- [ ] Anotar a senha da keystore e a da chave em `~/comedouro-segredos/keystore.txt`
- [ ] **Fazer uma cópia da `.jks` e das senhas fora do PC** (pendrive, gerenciador de senhas). Se perder, o celular não aceita a atualização do app: só desinstalando, o que apaga o login
- [ ] Anotar o SHA-1 dela: `keytool -list -v -keystore ~/comedouro-segredos/upload-keystore.jks -alias comedouro`
- [ ] Anotar o SHA-1 da chave de debug: `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android` (no Windows, `%USERPROFILE%\.android\debug.keystore`)

### 4.3 Google Cloud (login)
No mesmo projeto do Google Cloud em que fica (ou vai ficar) o `GOOGLE_CLIENT_ID`:
- [ ] **Tela de consentimento OAuth** configurada e **publicada** (os escopos básicos, e-mail e perfil, não pedem verificação do Google). Enquanto estiver em "Teste", só os e-mails da lista de testadores conseguem entrar
- [ ] **Cliente OAuth do tipo Web**: é o `GOOGLE_CLIENT_ID` do servidor. Não precisa de origem nenhuma (não há mais site)
- [ ] **Cliente OAuth do tipo Android** com o pacote `io.github.diegohenriquemelo.comedouro` e o **SHA-1 da keystore de release**
- [ ] **Outro cliente Android** com o mesmo pacote e o **SHA-1 de debug**
- [ ] Anotar o ID do cliente Web em `~/comedouro-segredos/google.txt`

### 4.4 Firebase (notificações)
- [ ] Criar um projeto no Firebase (pode ser o mesmo projeto do Google Cloud acima)
- [ ] Adicionar um app Android com o pacote `io.github.diegohenriquemelo.comedouro` e baixar o `google-services.json` para `~/comedouro-segredos/`
- [ ] Em Configurações do projeto → Contas de serviço → "Gerar nova chave privada": salvar como `~/comedouro-segredos/firebase-servidor.json`

### 4.5 DuckDNS e VPS
- [ ] Em duckdns.org: criar um subdomínio (ex.: `comedouro-diego`), apontar para o IP da VPS e anotar o **token** em `~/comedouro-segredos/duckdns.txt`
- [ ] Docker e Docker Compose instalados na VPS
- [ ] Liberar no firewall do provedor (e no `ufw`, se houver) as portas **443** e **8883**
- [ ] Criar uma chave SSH só para a CI: `ssh-keygen -t ed25519 -f ~/comedouro-segredos/deploy -C ci-comedouro` e pôr a `deploy.pub` no `~/.ssh/authorized_keys` de um usuário da VPS que esteja no grupo `docker`
- [ ] Anotar em `~/comedouro-segredos/vps.txt`: IP, usuário e porta do SSH
- [ ] Saber dizer se o Zézim usa as portas 80, 443 ou 8883 (`sudo ss -ltnp` na VPS mostra)

---

## 5. Fluxo de trabalho: branch, commit, PR, CI e release

### 5.1 Branches (GitFlow enxuto)

| Branch | Para quê | Regra |
|---|---|---|
| `main` | O que foi lançado. Cada release é uma tag nela | Protegida: só entra por PR, com a CI verde. Sem force push |
| `develop` | Integração. Sempre compila e passa nos testes | Protegida, como a `main` |
| `feat/aN-assunto`, `fix/…`, `chore/…`, `ci/…` | Uma etapa ou uma correção | Sai da `develop`, volta por PR, é apagada depois do merge |

- Toda branch nasce de uma `develop` atualizada: `git fetch && git switch develop && git pull --ff-only && git switch -c feat/a6-inicio`.
- Uma etapa = uma branch = um PR. Etapa grande pode virar mais de um PR, cada um verde sozinho.
- A proteção das branches é ligada na A1 com `gh api` (checagens obrigatórias: `servidor` e, a partir da A4, `app`).

### 5.2 Commits

- **Conventional commits em português, no gerúndio**, como o repo já faz: `feat(app): adicionando a tela de agenda`.
- Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`.
- Escopos: `server`, `app`, `ci`, `deploy`, `firmware`, `cad`, ou nenhum para `docs`.
- Um commit = uma mudança com sentido sozinha. Servidor e app em commits separados, mesmo no mesmo PR.
- Mudança que quebra contrato (API, protocolo) leva `!` e um rodapé `BREAKING CHANGE:` (ex.: a troca do cookie pelo token).
- Nunca commitar segredo (seção 3, D36). O `.gitignore` da A1 cobre `*.jks`, `key.properties`, `google-services.json`, `*-servidor.json` e `.env*` (menos `.env.example`).

### 5.3 Pull requests

- Título no mesmo formato do commit. Corpo pelo modelo `.github/pull_request_template.md` (criado na A1): **o que muda**, **por quê**, **como testar**, checklist (testes, lint, docs, roteiro atualizado).
- Só entra com a CI verde. O Claude confere com `gh pr checks --watch` antes de `gh pr merge --merge --delete-branch`.
- Se a CI falhar, o Claude corrige na mesma branch. Nunca desliga uma checagem para passar.

### 5.4 CI: `.github/workflows/ci.yml`

Roda em todo PR e em todo push na `develop` e na `main`. Dois jobs, os dois obrigatórios:

| Job | Passos |
|---|---|
| `servidor` | Node 24 + pnpm com cache; `pnpm install --frozen-lockfile`; `pnpm lint`; `pnpm typecheck`; `pnpm vitest run` com um serviço `mongo:8` no job (os testes de Mongo rodam de verdade) |
| `app` (a partir da A4) | Java 17; Flutter na versão fixada em `app/pubspec.yaml` (`environment.flutter`), com cache; `flutter pub get`; `dart format --output=none --set-exit-if-changed .`; `flutter analyze`; `flutter test`; `flutter build apk --debug` (garante que o Gradle monta). O `google-services.json` vem do segredo `GOOGLE_SERVICES_JSON` |

Os dois rodam sempre, sem filtro por pasta: uma checagem obrigatória que é pulada trava o PR.

### 5.5 Release: `.github/workflows/release.yml`

Roda quando uma tag `v*` chega ao GitHub. Ordem, e cada passo só roda se o anterior passou:

1. **Imagem do servidor:** `docker build` → `ghcr.io/diegohenriquemelo/comedouro-server:X.Y.Z` (e `:latest` só em versão final).
2. **APK:** decodifica a keystore e o `google-services.json` dos segredos; `flutter build apk --release --dart-define=API_URL=$API_URL --build-name=… --build-number=…` (D32); renomeia para `comedouro-vX.Y.Z.apk` e gera o `.sha256`.
3. **Deploy:** SSH na VPS → atualiza `IMAGEM_TAG` no `.env` de produção → `docker compose pull && docker compose up -d` → espera `https://<sub>.duckdns.org/health` responder `{"status":"ok"}` (até 2 min). Se falhar, a release não é publicada.
4. **Release no GitHub:** `gh release create vX.Y.Z --verify-tag --generate-notes` com o APK e o `.sha256` anexados. Tag `v0.*` ou com `-rc` sai marcada como **pré-release**.

**Segredos do GitHub** (criados pelo Claude com `gh secret set`, a partir da pasta da seção 4):

| Nome | O que é |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | A `upload-keystore.jks` em base64 |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Senhas e alias da keystore |
| `GOOGLE_SERVICES_JSON` | O `google-services.json` em base64 |
| `VPS_HOST`, `VPS_USER`, `VPS_PORT`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS` | Acesso da CI à VPS |
| `API_URL` (variável, não segredo) | `https://<sub>.duckdns.org` |

O `.env` de produção (`GOOGLE_CLIENT_ID`, MQTT, Firebase, DuckDNS) existe **só na VPS**, em `/opt/comedouro/.env`, com permissão 600.

### 5.6 Como sai uma release

1. PR `develop` → `main` com o título `release: vX.Y.Z` e, no corpo, o que entra (lista dos PRs).
2. CI verde → merge.
3. Tag anotada na `main`: `git tag -a vX.Y.Z -m "vX.Y.Z" && git push origin vX.Y.Z`.
4. Acompanhar o `release.yml` (`gh run watch`) até a release aparecer com o APK.
5. Trazer a `main` de volta: `git switch develop && git merge --ff-only origin/main || git merge origin/main`, e push.

| Release | Sai depois de | O que dá para fazer no celular |
|---|---|---|
| v0.1.0 (pré) | A5 | Entrar com Google, ver a lista, criar um comedouro simulado e um aparelho com o código, ver e cadastrar pets na lista, sair |
| v0.2.0 (pré) | A8 | Tudo de um comedouro: início, servir, agenda, histórico e ajustes |
| v0.3.0 (pré) | A9 | Cadastro do pet com foto e notificações |
| v1.0.0-rc.1 (pré) | A10 | Paridade completa. É aqui que o `/goal` termina |
| v1.0.0 | Seu roteiro da seção 9 | A versão final |

---

## 6. Arquitetura

```
  Celular (app Flutter) ──HTTPS + Bearer──► Traefik (443) ──► Fastify /v1 ──► MongoDB
                        ◄──── FCM ────────── firebase-admin ◄──┘   │
  ESP32 ──────────────────MQTT + TLS──────► Traefik (8883) ──► broker aedes (1883, interno)
```

### 6.1 O app (`app/`)

```
app/
  pubspec.yaml            versão do Flutter fixada em environment.flutter
  assets/fonts/           Figtree (variável) + OFL.txt
  assets/icons/           os SVG de linha do ui.tsx
  lib/
    main.dart             Firebase, canal de notificação, runApp
    app.dart              MaterialApp.router, tema, sessão
    config.dart           API_URL (String.fromEnvironment)
    api/                  api_client.dart (interface), http_api_client.dart, models.dart, api_error.dart
    session/              session_controller.dart, token_store.dart (flutter_secure_storage)
    push/                 push_service.dart (FCM + permissão + notificação em primeiro plano)
    ui/                   tokens.dart, theme.dart e os componentes do UI-UX: AppCard, StateLine,
                          Notice, FeedbackLine, ConfirmDialog, Meter, Stepper, Field, Loading,
                          LoadError, AppIcon, TabBar própria
    state/                loadable.dart, action_runner.dart (D22)
    messages.dart         porte do messages.ts (frases, situation, toneFor, fieldFor…)
    router.dart           go_router (D23)
    pages/                feeders, login, pairing, home, schedule, history, settings, pet, account
  test/                   um arquivo por tela/módulo, com o fake do ApiClient
```

**Pacotes:** `http`, `go_router`, `flutter_secure_storage`, `google_sign_in`, `firebase_core`, `firebase_messaging`, `flutter_local_notifications`, `image_picker`, `image`, `connectivity_plus`, `intl`, `flutter_svg`, `flutter_launcher_icons` (dev). Nada além disso sem um motivo escrito no PR.

**Endereço do servidor (F8):** `String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000')` (o `10.0.2.2` é o seu PC visto do emulador). No celular, em debug: `flutter run --dart-define=API_URL=http://<ip-do-pc>:3000`. O http em texto puro só é permitido no build de debug (`android/app/src/debug/` com `network_security_config`); o release só fala https.

**Ícone e abertura:** ícone gerado do `logo.svg` do PWA (guardado em `app/assets/`), ícone adaptativo com fundo pêssego `#FCE6D8`; tela de abertura do Android 12 em `#FAF7F4`, sem animação.

### 6.2 O servidor

- **Sessão (D38):** sai `@fastify/cookie`, `SESSION_COOKIE`, `COOKIE_SECURE` e o `rejectForeignOrigin` (não há mais navegador). `requireUser` lê `Authorization: Bearer`.
- **Push (D37):** sai `web-push`, `VAPID_*` e o script `pnpm vapid`. Entra um `FcmNotifier` (`firebase-admin`) atrás da mesma porta do notificador de hoje, e `FIREBASE_SERVICE_ACCOUNT_FILE` no `.env`. Sem esse arquivo, o servidor sobe com push desligado, como hoje sem VAPID.
- **Estáticos:** sai `@fastify/static`, `webDist`, `WEB_DIST`, a etapa `web` do `Dockerfile` e a linha do compose.
- O resto da API `/v1` não muda.

---

## 7. Etapas

Cada etapa: branch própria → testes primeiro → código → lint, tipos e testes verdes → PR → CI verde → merge → marcar aqui (checkboxes, tabela e linha "Progresso" do topo, com a data).

| Etapa | Entrega | Branch | Situação |
|---|---|---|---|
| A0 | Conferir os pré-requisitos e criar os segredos no GitHub | (sem branch) | ⬜ |
| A1 | Repo: tag `pwa-final`, remover `web/`, servidor só API, CI do servidor, proteção, modelo de PR | `chore/a1-repo-ci` | ⬜ |
| A2 | Servidor para o app: token Bearer e FCM | `feat/a2-servidor-app` | ⬜ |
| A3 | P7 antecipada: VPS, DuckDNS, Traefik, MQTT TLS, backup, deploy pela CI | `feat/a3-deploy` | ⬜ |
| A4 | Base do app: projeto, tema, componentes, API, mensagens, rotas, CI do app | `feat/a4-base-app` | ⬜ |
| A5 | Login, sessão, lista de comedouros, pareamento, conta → **v0.1.0** | `feat/a5-login-lista` | ⬜ |
| A6 | Comedouro: abas, início e histórico | `feat/a6-inicio-historico` | ⬜ |
| A7 | Agenda | `feat/a7-agenda` | ⬜ |
| A8 | Ajustes → **v0.2.0** | `feat/a8-ajustes` | ⬜ |
| A9 | Pet com foto e notificações → **v0.3.0** | `feat/a9-pet-push` | ⬜ |
| A10 | Paridade fechada, docs → **v1.0.0-rc.1** | `docs/a10-paridade` | ⬜ |

### A0 — Pré-requisitos
- [ ] Cada item da seção 4 existe (arquivo presente, `flutter doctor`, `gh auth status`, `ssh` na VPS com a chave da CI responde)
- [ ] Portas 80/443/8883 da VPS: livres → segue; ocupadas pelo Zézim → **parar e perguntar** (D34)
- [ ] Segredos e a variável `API_URL` criados no GitHub (seção 5.5)

**Pronto quando:** `gh secret list` mostra os 9 segredos e `gh variable list` mostra `API_URL`.

### A1 — Repo e CI
- [ ] `git tag -a pwa-final -m "último commit com o PWA"` na `develop` atual, e push da tag (não começa com `v`: não dispara release)
- [ ] Remover `web/`; tirar do servidor o `@fastify/static`, o `webDist` e o `WEB_DIST`; tirar a etapa `web` do `Dockerfile` e a linha do `docker-compose.yml`
- [ ] `.gitignore` com os segredos (seção 5.2)
- [ ] `.github/workflows/ci.yml` com o job `servidor` (seção 5.4)
- [ ] `.github/pull_request_template.md`
- [ ] Proteção da `main` e da `develop` (seção 5.1)

**Pronto quando:** o PR da A1 passa no job `servidor`; `git ls-tree -d origin/develop web` não mostra nada; `gh api repos/DiegoHenriqueMelo/comedouro-esp/branches/develop/protection` responde com a checagem `servidor`.

### A2 — Servidor para o app
- [ ] **Testes primeiro:** login (Google e dev) devolve `token`; uma rota fechada aceita `Authorization: Bearer` e recusa sem ele (401); `DELETE /sessao` com o token encerra a sessão; o cookie não é mais lido nem escrito
- [ ] **Testes primeiro:** registrar, remover e testar um token FCM; um aviso vai para todos os tokens do dono e leva o apelido no texto (D16); token recusado pelo FCM é apagado; sem a conta de serviço, `GET /push/opcoes` diz `ativo: false`
- [ ] Implementar (seção 6.2); `.env.example` atualizado; coleção antiga de inscrições Web Push apagada na subida
- [ ] Commits separados com `!` e `BREAKING CHANGE:` (seção 5.2)

**Pronto quando:** `pnpm lint`, `pnpm typecheck` e `pnpm vitest run` verdes em `server/` (com o Mongo no ar), e `grep -rn "web-push\|cookie\|VAPID" server/src` não acha nada.

### A3 — P7 antecipada: deploy
Herda a P7 do [ROTEIRO-PRODUTO.md](ROTEIRO-PRODUTO.md), com as decisões F17, F18, D34 e D35.
- [ ] `deploy/docker-compose.prod.yml`: Traefik (443 e 8883, certificado pelo DuckDNS), servidor pela imagem do GHCR, Mongo sem porta exposta
- [ ] `deploy/deploy.sh`: o mesmo script que a CI roda por SSH (pull, up, espera o `/health`)
- [ ] `/opt/comedouro/.env` na VPS (permissão 600), com `DEV_LOGIN` desligado e `FIREBASE_SERVICE_ACCOUNT_FILE` apontando para o arquivo copiado
- [ ] Backup: `mongodump` diário por cron, 7 dias guardados (D35)
- [ ] O `pnpm simulador` aceita `mqtts://` (para conferir o TLS sem o ESP32)
- [ ] Jobs de imagem e deploy no `release.yml` (o do APK entra na A5)
- [ ] Primeira subida pelo `deploy.sh`, à mão, para conferir antes da CI

**Pronto quando:** `curl -fsS https://<sub>.duckdns.org/health` devolve `{"status":"ok"}`; `openssl s_client -connect <sub>.duckdns.org:8883 -brief` mostra o certificado Let's Encrypt; o simulador conecta por `mqtts://` com uma credencial de pareamento; `docker ps` na VPS mostra os contêineres do Zézim intactos.

### A4 — Base do app
- [ ] `flutter create --org io.github.diegohenriquemelo --project-name comedouro --platforms android app`
- [ ] Tokens e tema do UI-UX (cores 3.1–3.3, sombra, cantos e espaços 3.4, tipografia 4), fonte e ícones (D25, D26)
- [ ] Componentes da seção 5 do UI-UX, cada um com teste de widget
- [ ] `messages.dart`: porte do `messages.ts`, com os testes de `messages.test.ts` e `situation.test.ts` portados (seção 10)
- [ ] `ApiClient`, modelos (os tipos do `api.ts`), `ApiError`, `Loadable`, `ActionRunner`, `router.dart` (com os testes de rotas portados)
- [ ] Aviso "Sem conexão" (`connectivity_plus`), ícone e tela de abertura (seção 6.1)
- [ ] Job `app` na CI e na proteção das branches

**Pronto quando:** em `app/`, `flutter analyze` diz "No issues found!", `flutter test` diz "All tests passed!" e `flutter build apk --debug` gera o APK; o job `app` passa no PR.

### A5 — Login, sessão e lista → v0.1.0
- [ ] Tela de login: botão do Google (D39), "Entrar como dev" só quando o servidor oferece, as duas mensagens de "não configurado" adaptadas ao app
- [ ] Sessão: token no armazenamento seguro, 401 no meio do uso volta para o login, sem conexão não manda para o login
- [ ] Lista de comedouros (dashboard por gravidade), adicionar comedouro (aparelho ou simulado, copiar agenda), cartão de pets, cartão "Sua conta" com "Sair"
- [ ] Bloco do código de pareamento (contagem, vencido, gerar outro)
- [ ] Job do APK no `release.yml`
- [ ] Release **v0.1.0** (seção 5.6)

**Pronto quando:** os testes de `session`, `feeders` e `pairing` (seção 10) estão portados e verdes, e `gh release view v0.1.0 --json isPrerelease,assets` mostra `isPrerelease: true` e o `comedouro-v0.1.0.apk`.

### A6 — Comedouro: abas, início e histórico
- [ ] Tela do comedouro com as 4 abas (Início, Agenda, Histórico, Ajustes) e o "‹ Comedouros"
- [ ] Início: frase de situação, Online/Offline, "Simulado", alertas com "Entendi", servir com o seletor de porções, "Servir mesmo assim", indicadores (tigela, garrafa, hoje), configuração sincronizada ou pendente, a tela de código quando não está pareado
- [ ] Histórico: agrupado por dia (hoje, ontem, data), "Ver mais"

**Pronto quando:** os testes do `ServeCard` e as funções de apoio do histórico estão portados e verdes.

### A7 — Agenda
- [ ] Lista de refeições com hora (seletor nativo), porções, ativa ou desativada, adicionar (horário livre), remover, salvar, soma contra o limite diário
- [ ] Erro de regra apontando os horários que o servidor devolveu
- [ ] Pausar "Até eu religar" ou "Até um dia", aviso de pausada com "Religar agenda"
- [ ] Copiar de outro comedouro, com confirmação

**Pronto quando:** os testes da `SchedulePage` (seção 10) estão portados e verdes.

### A8 — Ajustes → v0.2.0
- [ ] Cartões Comedouro (apelido), Alimentação, Mecânica, Aparelho (pareado em, parear de novo, código), Manutenção (tarar, calibrar a balança, soltar porções para pesar, testar ângulos), Simulador (só no simulado), Remover este comedouro (pop-up)
- [ ] Erro de regra no campo certo (`fieldFor`)
- [ ] Release **v0.2.0**

**Pronto quando:** os testes de remover comedouro e de `fieldFor` estão portados e verdes, e a v0.2.0 está publicada com o APK.

### A9 — Pet com foto e notificações → v0.3.0
- [ ] Tela do pet: novo e editar, nome, espécie, nascimento (seletor de data), peso, foto (câmera ou galeria, trocar, remover, D29), remover pet com confirmação
- [ ] Cartão "Notificações": os 5 estados (sem suporte, servidor desligado, bloqueado, desativado, ativado), "Ativar neste aparelho", "Desativar", "Enviar um teste" (D30)
- [ ] Release **v0.3.0**

**Pronto quando:** os testes de `pets` estão portados e verdes, e o "Enviar um teste" de um APK da v0.3.0 faz o servidor da VPS responder 2xx (log do `release.yml` ou do servidor).

### A10 — Paridade e documentos → v1.0.0-rc.1
- [ ] Seção 10 com **todos** os testes marcados e o arquivo Flutter de cada um
- [ ] Documentos da seção 11 atualizados
- [ ] Release **v1.0.0-rc.1**

**Pronto quando:** `grep -c "^- \[ \] .*→$" docs/ROTEIRO-APP-FLUTTER.md` dá 0 (só as linhas da seção 10 terminam na seta; o roteiro manual da seção 9 é seu e fica em aberto), e `gh release view v1.0.0-rc.1` mostra o APK.

---

## 8. O que fica fora

- iOS, Play Store, tema escuro, widget na tela inicial do celular, deep link vindo de fora do app.
- A sobra da P5 (previsão calculada no servidor), a P6 (excluir conta) e o rate limit do login: vêm depois, já no app.
- Firmware: continua seu. A A3 só exige que o simulador conecte por TLS; o ESP32 passar a usar `mqtts://8883` é tarefa sua (F-itens do roteiro do produto).
- Funções novas que o PWA não tinha. Se aparecer vontade no meio, vira item da seção 12.

---

## 9. Roteiro manual no APK (o seu "pode lançar")

Com a `v1.0.0-rc.1` instalada, um comedouro simulado e outro "aparelho" sem parear:

**Entrar e sair**
- [ ] Entrar com o Google; "Sair" volta para o login; com o celular sem rede, o app mostra o erro e "Tentar de novo", sem mandar para o login

**Lista de comedouros**
- [ ] O que tem problema aparece primeiro; cada cartão mostra estado, última e próxima refeição e para quantos dias dá a ração
- [ ] Adicionar um simulado leva direto para ele; adicionar um aparelho leva para o código; "Copiar agenda" de outro comedouro aparece quando há outro
- [ ] Apelido recusado mostra o erro embaixo do campo

**Início**
- [ ] A frase do topo diz quando serviu e quando é a próxima; pausado, diz até quando
- [ ] "Servir agora" com 1 e com 3 porções; com a tigela cheia aparece "Servir mesmo assim"; no limite diário não aparece
- [ ] Alerta com "Entendi"; tigela, garrafa e "hoje" com números; "Configuração sincronizada"
- [ ] O aparelho não pareado mostra o código, a contagem e "Gerar outro código" quando vence

**Agenda**
- [ ] Adicionar, mudar a hora pelo seletor, mudar porções, desativar, remover e salvar; a soma das porções aparece contra o limite
- [ ] Um horário que fere uma regra mostra o erro naquele horário
- [ ] Pausar até religar, pausar até um dia, religar; copiar de outro comedouro pede confirmação

**Histórico**
- [ ] Agrupado em hoje, ontem e datas; "Ver mais" traz mais linhas

**Ajustes**
- [ ] Salvar apelido e ajustes; erro de regra aparece no campo certo; trocar o fuso
- [ ] No simulado: mudar a ração da tigela e da garrafa, desligar a balança, religar os sensores
- [ ] Remover comedouro: a janela abre com o foco em "Cancelar", o voltar do sistema fecha sem remover, "Remover" apaga e volta para a lista

**Pet**
- [ ] Cadastrar com foto da câmera; editar trocando pela galeria; remover a foto; remover o pet

**Notificações**
- [ ] Ativar pede a permissão do Android; "Enviar um teste" chega com o app aberto e com o app fechado; tocar na notificação abre o app; desativar para de chegar

**O jeito Android**
- [ ] O voltar do sistema faz o mesmo que "‹ Comedouros" e "‹ Voltar", e na lista fecha o app
- [ ] Com o celular no modo escuro, o app continua claro; com a fonte do sistema grande, nada corta
- [ ] Puxar para atualizar na lista, no início e no histórico

---

## 10. Rastreio dos testes do PWA

Cada teste do `web/` (na tag `pwa-final`) vira um teste no app. Ao portar, marcar `[x]` e escrever o arquivo Flutter depois da seta. 91 itens: 89 casos `it` e 2 grupos `it.each` (cada grupo conta como um).

**`session.test.tsx`**
- [ ] sessão no app › sem sessão, abre a tela de login →
- [ ] sessão no app › sem conexão, não manda para o login: mostra o erro e "Tentar de novo" →
- [ ] sessão no app › entrar como dev leva para dentro do app →
- [ ] sessão no app › quando a sessão acaba no meio do uso, volta para o login →
- [ ] sessão no app › um 401 da API avisa o app; um 401 do próprio login, não →
- [ ] LoginCard › sem Google e sem dev, explica o que configurar →
- [ ] LoginCard › sem dev, o botão "Entrar como dev" não aparece →
- [ ] Sua conta › mostra nome e e-mail, e "Sair" encerra a sessão →

**`feeders.test.tsx`**
- [ ] rotas › lê a lista, o início e as abas de um comedouro →
- [ ] rotas › uma aba desconhecida vira o início; um caminho desconhecido, a lista →
- [ ] rotas › monta o caminho de volta →
- [ ] estado no dashboard › offline é problema; o aviso mais grave aparece pelo nome; o resto, tudo certo →
- [ ] estado no dashboard › a porção que não saiu é problema, mesmo sem o aviso ter chegado →
- [ ] estado no dashboard › pausado, sem outro problema: aviso com o dia em que volta →
- [ ] estado no dashboard › aparelho que ainda não pareou: aviso, antes de tudo →
- [ ] detalhes no dashboard › última e próxima refeição, e para quantos dias dá a ração →
- [ ] detalhes no dashboard › sem previsão, mostra o nível; com menos de 1 dia, diz isso →
- [ ] detalhes no dashboard › pausado com outro aviso na frente: a pausa aparece nos detalhes →
- [ ] detalhes no dashboard › aparelho esperando o pareamento: diz onde está o código →
- [ ] detalhes no dashboard › bySeverity: problema, depois aviso, depois tudo certo, sem trocar a ordem dentro de cada um →
- [ ] FeedersPage › o que tem problema aparece primeiro →
- [ ] FeedersPage › com outro comedouro na conta, dá para criar já copiando a agenda dele →
- [ ] FeedersPage › lista os comedouros, e tocar num deles abre as telas dele →
- [ ] FeedersPage › sem comedouros, já mostra o formulário; sem broker, "aparelho" fica indisponível →
- [ ] FeedersPage › criar um simulado leva direto para ele →
- [ ] FeedersPage › criar um aparelho leva para a tela dele, onde está o código →
- [ ] FeedersPage › apelido recusado: o erro aparece embaixo do campo →
- [ ] remover comedouro › pede confirmação, remove e volta para a lista →
- [ ] remover comedouro › a confirmação é uma janela por cima da tela, com o foco em Cancelar →
- [ ] remover comedouro › Esc ou tocar fora fecham a janela sem remover (no app: voltar do sistema ou tocar fora) →
- [ ] remover comedouro › se a remoção falhar, o motivo aparece dentro da janela →
- [ ] remover comedouro › cancelar não remove nada →

**`pairing.test.tsx`**
- [ ] formato do código › separa em dois grupos de 3 →
- [ ] formato do código › conta o tempo que falta, e diz quando venceu →
- [ ] quando foi pareado › diz hoje, ontem, ou a data →
- [ ] PairingBlock › mostra o código que ainda vale, sem gerar outro →
- [ ] PairingBlock › sem código valendo, gera um →
- [ ] PairingBlock › parear de novo (fresh) sempre gera um código novo →
- [ ] PairingBlock › quando vence, avisa, e "Gerar outro código" troca o código →

**`pages/pages.test.tsx`**
- [ ] ServeCard › serve a quantidade escolhida e confirma →
- [ ] ServeCard › com a tigela cheia, mostra os gramas e oferece "servir mesmo assim", que manda forcar →
- [ ] ServeCard › no limite diário, mostra a mensagem e não oferece forçar →
- [ ] ServeCard › enquanto o alimentador serve, o botão fica desabilitado →
- [ ] SchedulePage › pausar até eu religar manda ate: null →
- [ ] SchedulePage › pausar até um dia manda a data escolhida →
- [ ] SchedulePage › pausada: o aviso fica no topo, com o botão de religar →
- [ ] SchedulePage › copiar de outro comedouro pede confirmação e só oferece os outros →
- [ ] SchedulePage › mostra a agenda salva e a soma das porções contra o limite →
- [ ] SchedulePage › um erro de regra aparece com os horários que o servidor apontou →
- [ ] funções de apoio › freeTime escolhe um horário que ainda não está na agenda →
- [ ] funções de apoio › groupByDay junta os itens do mesmo dia, mantendo a ordem →
- [ ] funções de apoio › fromForm aceita vírgula e aponta o campo que não é número →

**`pets.test.tsx`**
- [ ] idade e legenda › conta anos e meses completos →
- [ ] idade e legenda › a legenda junta espécie, idade e peso, pulando o que falta →
- [ ] rotas dos pets › /pets/novo é um cadastro novo; /pets/<id>, um que existe →
- [ ] fromPetForm › vazio vira null, vírgula vira ponto, e peso que não é número aponta o campo →
- [ ] PetForm › cadastra um pet novo e volta para a lista →
- [ ] PetForm › com foto escolhida, envia a foto reduzida depois de salvar →
- [ ] PetForm › se só a foto falhar, tentar de novo não cria outro pet →
- [ ] PetForm › um erro de regra aparece embaixo do campo →
- [ ] PetForm › editar: remover a foto apaga no servidor ao salvar →
- [ ] PetForm › remover o pet pede confirmação →

**`messages.test.ts`**
- [ ] messageFor › cada motivo vira uma frase clara (it.each) →
- [ ] messageFor › tigela_com_racao mostra quantos gramas a tigela tem →
- [ ] messageFor › ocupado com o alimentador em VAZIO explica o que fazer →
- [ ] messageFor › um motivo desconhecido ou um erro qualquer vira a mensagem genérica →
- [ ] canForce › só a recusa pela tigela pode ser forçada →
- [ ] historyLine › refeição servida mostra porções, gramas e origem →
- [ ] historyLine › uma porção fica no singular →
- [ ] historyLine › pedido recusado mostra o motivo em palavras →
- [ ] historyLine › um tipo desconhecido aparece sem quebrar a tela →
- [ ] apoio › needsAcknowledge: só os alertas que não se resolvem sozinhos →
- [ ] apoio › formatGrams arredonda para uma casa e usa vírgula →
- [ ] apoio › formatDay diz hoje, ontem ou a data →
- [ ] apoio › activePortions soma só as refeições ativas →

**`situation.test.ts`**
- [ ] situation › com tudo bem, diz quando o comedouro serviu e quando é a próxima refeição →
- [ ] situation › sem apelido, fala em "O comedouro" →
- [ ] situation › diz "ontem" e "amanhã" quando a refeição não é de hoje →
- [ ] situation › uma refeição de dias atrás aparece com a data →
- [ ] situation › sem nenhuma refeição e sem agenda, diz as duas coisas →
- [ ] situation › offline: a frase começa pelo problema e não promete a próxima refeição →
- [ ] situation › offline desde ontem, e offline sem nunca ter conectado →
- [ ] situation › com a porção que não saiu, a frase começa pelo problema →
- [ ] toneFor › recusa é aviso, falha é problema →
- [ ] toneFor › um erro que não veio da API é problema →
- [ ] fieldFor › leva cada regra ao campo certo →
- [ ] fieldFor › um erro sem dono não aponta campo nenhum →
- [ ] alertTone › ração acabando, refeição pulada e reinício são avisos; o resto é problema →
- [ ] pausa (D19) › pauseUntil: hoje, amanhã, um dia ou até religar →
- [ ] pausa (D19) › pausada, a frase diz até quando, no lugar da próxima refeição →
- [ ] pausa (D19) › um problema continua vindo antes da pausa →

Testes que só existiam por causa do navegador (cookie, service worker, `window.history`) viram o equivalente no app (token, FCM, `go_router`), e não são apagados sem um substituto.

---

## 11. Documentos que mudam (na A10)

| Documento | O que muda |
|---|---|
| `CLAUDE.md` | "PWA (`web/`)" vira "app Android em Flutter (`app/`)"; o guia de UI/UX vale para o `app/` |
| [mentoria.md](mentoria.md) | Tabela "quem faz o quê": o app Flutter é do Claude; comandos de revisão do `app/` (`flutter analyze`, `flutter test`) |
| [UI-UX.md](UI-UX.md) | Onde moram os tokens (`app/lib/ui/tokens.dart`) e os componentes; seção nova "Comportamento Android" (D23, D24, D27, D28, D30); o resto continua valendo como está |
| [GUIA.md](GUIA.md) | De "servidor em casa + PWA" para "serviço na VPS + APK": instalar o APK da release, entrar, adicionar comedouro, ativar notificações; e o lado do servidor (`.env` de produção, Firebase, deploy) |
| [ROTEIRO-PRODUTO.md](ROTEIRO-PRODUTO.md) | P7 marcada como feita na A3; nota de que a sobra da P5 e a P6 seguem no app |
| [glossario.md](glossario.md) | Termos: token de sessão, FCM, release, pré-release |
| `README.md` | Estrutura do repo (`app/` no lugar de `web/`), selo da CI, link para a última release |
| `.env.example` | Sem VAPID e sem cookie; com `FIREBASE_SERVICE_ACCOUNT_FILE` |
| `app/README.md` (novo) | Rodar em debug no emulador e no celular (`--dart-define`), rodar os testes, gerar o APK |

---

## 12. Pendências e riscos

| Item | Quem | Nota |
|---|---|---|
| Cópia do backup fora da VPS (D35) | Você decide o destino | Até lá, um problema no disco da VPS leva os dados |
| Cópia da keystore fora do PC (4.2) | Você | Sem ela, perder o PC = reinstalar o app em todo celular |
| Portas 80/443/8883 em uso pelo Zézim | Você responde na A0 | Muda o desenho do Traefik (D34) |
| Firmware em `mqtts://8883` | Você, com mentoria | Até lá, o ESP32 de verdade não conecta na VPS; o simulado sim |
| Tela de consentimento do Google em "Teste" | Você | Só os e-mails de teste conseguem entrar |

---

## 13. Para o `/goal` no outro PC

**Como retomar:** `git fetch`, `git switch develop`, `git pull --ff-only`, ler este roteiro e começar pela primeira etapa com ⬜. O código do PWA está em `git show pwa-final:web/…`.

**Parar e perguntar quando:** faltar um pré-requisito da seção 4; as portas da VPS estiverem com o Zézim; um passo exigir mexer em contêiner, volume ou configuração que não seja do comedouro; um teste não ficar verde sem mudar o comportamento combinado neste roteiro.

**Condição para dar o `/goal` por cumprido** (cada linha provada pela saída do comando, na conversa):

1. `gh release view v1.0.0-rc.1 --json isPrerelease,assets` → `isPrerelease: true` e o asset `comedouro-v1.0.0-rc.1.apk`
2. `curl -fsS https://<sub>.duckdns.org/health` → `{"status":"ok"}`
3. `gh run list --workflow ci.yml --branch develop -L 1` → `completed success`
4. Em `app/`: `flutter analyze` → "No issues found!" e `flutter test` → "All tests passed!"
5. Em `server/`: `pnpm lint`, `pnpm typecheck` e `pnpm vitest run` sem falha
6. `git ls-tree -d origin/develop web` → vazio
7. `grep -c "^- \[ \] .*→$" docs/ROTEIRO-APP-FLUTTER.md` → `0` (seção 10 toda portada; hoje dá 91)
8. Tabela da seção 7 com A0–A10 em ✅
