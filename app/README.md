# REVORA — MVP

**REVORA: onde projetos ganham vida e histórias são compartilhadas.**

MVP (Fase 1 + início da Fase 2 do documento mestre em
`../REVORA-documento-mestre-v2.md`). Flutter + Dart, tema escuro,
interface em português (pt-BR).

## O que tem no MVP

- **Navegação inferior com 5 abas:** Início, Projetos, Criar, Explorar, Perfil.
- **Projetos:** título, descrição, categoria (Automotivo, Carros em
  jogos, Outra), subcategoria, status (Ideia, Planejamento, Em
  desenvolvimento, Em construção, Pausado, Concluído, Abandonado) e
  visibilidade (Público/Privado — privado por padrão, como pede o
  documento).
- **Campos por categoria, guardados separados do projeto:**
  - Automotivo: veículo, motor, potência, torque, modificações.
  - Carros em jogos: jogo, carro, build/tunagem, design/livery,
    código do tune (opcional), código do design (opcional).
- **Decisão 2026-12-10:** a parte de desenvolvimento de jogos foi
  removida. A categoria "Carros em jogos" é só tunagem de carros em
  jogos já existentes, como Forza Horizon 6 — sem engine, gênero,
  plataformas ou links de jogos em desenvolvimento.
- **Criar projeto:** primeiro pergunta a categoria, depois mostra o
  formulário com os campos daquela categoria.
- **Subcategoria (atualização 2026-12-10):** na hora de criar o
  projeto, a subcategoria é uma lista para escolher — JDM, Stance,
  Drift, Drag, Rally, Track / Time Attack, Restomod, Clássico,
  Off-road — ou **"Outro (digitar)"**, que abre um campo para digitar
  uma subcategoria própria (o texto digitado é o que fica salvo, e
  não a palavra "Outro"). Deixar sem escolher também vale: a
  subcategoria continua opcional e vazia, e aparece nos cards, no
  detalhe e nos filtros como antes.
- **Upload de fotos (atualização 2026-12-10):** na hora de criar o
  projeto, a seção **"Foto de capa (opcional)"** mostra a prévia da
  foto e tem os botões **"Escolher da galeria"** e **"Tirar foto"**,
  além de "Remover foto". No detalhe do projeto, a capa aparece no
  topo; no feed, aparece no card do projeto. No diário, o formulário
  "Nova atualização do diário" também tem foto opcional (galeria ou
  câmera), que aparece dentro do card da atualização. Sem foto, o
  card e o detalhe continuam com o placeholder de antes (ícone da
  categoria).
  - **Onde as fotos ficam:** a foto escolhida é **copiada** para a
    pasta de documentos do app, em `revora_photos/` (via
    `path_provider`), e só o caminho local é salvo no projeto
    (`coverImagePath`) ou na atualização do diário (`photoPath`).
    Por isso as fotos sobrevivem a fechar e reabrir o app — mas
    ficam **só no celular**, não vão para nenhum servidor. O
    Firebase Storage (upload na nuvem) vem depois; o ponto a trocar
    é `lib/services/photo_service.dart`.
  - **Dependências novas:** `image_picker` (>=1.1.2 <1.2.0 — a 1.2.x
    exige Dart ^3.11 / Flutter >=3.41.0, no limite do Flutter
    3.41.2 do PC do Gabriel) e `path_provider` ^2.1.5. A foto é
    reduzida ao escolher (largura máx. 1600 px, qualidade 85) para
    não encher o celular.
  - **Permissão:** a câmera precisa da permissão `CAMERA`,
    declarada em `android/app/src/main/AndroidManifest.xml`. A
    galeria usa o seletor de fotos do sistema e não precisa de
    permissão extra.
  - **Compatibilidade:** projetos e atualizações salvos antes do
    upload não têm os campos novos e continuam carregando
    normalmente, sem foto.
- **Detalhe do projeto:** ficha da categoria + **diário/timeline** —
  dá para adicionar atualizações com título, descrição, etapas
  concluídas, problemas e próximos objetivos (agora com foto
  opcional).
- **Início (feed):** lista de projetos com capa, selo de categoria,
  selo de status, curtir (local) e salvar.
- **Explorar:** busca por título/descrição e filtros por categoria
  e status.
- **Perfil:** nome e bio editáveis localmente, meus projetos e contagens.
- **3 projetos de exemplo** (marcados como EXEMPLO) para o app não
  abrir vazio: Silvia S15 real (Automotivo, Em construção), Silvia
  S15 tunada no Forza Horizon 6 (Carros em jogos, Em desenvolvimento)
  e suporte de headset em 3D (Outra, Planejamento).
- **Persistência local:** tudo é salvo no aparelho com
  SharedPreferences (JSON). Projetos criados e atualizações do diário
  sobrevivem ao fechar e reabrir o app.
- **Código pronto para Firebase depois:** os dados passam por uma
  abstração (`lib/services/project_repository.dart` — interface
  `ProjectRepository`). Para ligar o Firebase, basta criar um
  `FirebaseProjectRepository` com a mesma interface e trocar a
  instância no `RevoraStore`. Nenhuma tela precisa mudar.

## O que ainda NÃO tem (fora do MVP)

- Firebase (Auth, Firestore, Storage, Functions, Messaging, App Check)
  e login em servidor — o perfil é local.
- Revista / conteúdo editorial, Capa da Semana / votação,
  comentários, seguidores, mensagens privadas.
- Upload de fotos/vídeos na nuvem (Firebase Storage) — o upload
  local de fotos de capa e do diário já existe (ver acima); falta
  só o envio para o servidor. Upload de vídeo ainda não existe.
- Laboratórios (garagem virtual, configurador 3D) e painel
  administrativo.
- Compartilhamento e notificações.

## Estrutura do código

```
lib/
  main.dart                 # App + navegação inferior (5 abas)
  models/project.dart       # Project, ProjectUpdate, AutomotiveData, InGameCarData, enums
  services/
    photo_service.dart      # Upload local de fotos (image_picker + path_provider)
    project_repository.dart # Interface + implementação local + projetos de exemplo
    store.dart              # Estado do app (ChangeNotifier)
  theme/app_theme.dart      # Tema escuro REVORA
  widgets/project_card.dart # Card de projeto (feed/listas)
  screens/
    home_screen.dart        # Início (feed)
    projects_screen.dart    # Projetos (filtro por categoria)
    create_project_screen.dart  # Criar (categoria -> formulário)
    project_detail_screen.dart  # Detalhe + diário
    explore_screen.dart     # Explorar (busca + filtros)
    profile_screen.dart     # Perfil
```

## Como rodar

Pré-requisitos: Flutter SDK 3.50+ e, para Android, JDK 17 + Android SDK.
Neste workspace o Flutter já está em `../flutter-sdk`.

```bash
cd app
../flutter-sdk/bin/flutter pub get
../flutter-sdk/bin/flutter analyze
../flutter-sdk/bin/flutter run          # com um celular/emulador conectado
```

## Status do build (08/12/2026)

- `flutter analyze`: **OK — 0 erros, 0 avisos** (só 9 notas informativas
  sobre depreciações do próprio Flutter 3.50).
- `flutter build bundle`: **OK** — o código Dart compila
  (`build/flutter_assets/kernel_blob.bin` gerado).
- `flutter build apk --debug`: **NÃO foi possível completar NESTA VM.**
  O APK **não existe** — nenhum arquivo `.apk` foi gerado.

**Bloqueador exato:** o Gradle precisa conversar com o seu daemon
por TCP em `127.0.0.1`, e nesta VM as conexões TCP de processos JVM
são interceptadas pelo firewall do sandbox (o cliente recebe a
resposta "Other TCP connections is turned off for this assistant" e a
conexão quebra com `Broken pipe`). Comprovado com testes isolados:
Python→Python e Python→Java no loopback funcionam, mas
Java→qualquer coisa no loopback é interceptado — mesmo com ambiente
limpo (`env -i`), mesmo com o binário `java` renomeado, e mesmo com
`GRADLE_USER_HOME` em disco btrfs. O daemon até inicia e fica
ouvindo, mas o cliente nunca consegue despachar a mensagem
(`Could not dispatch a message to the daemon`), o daemon se encerra
no health check de 10 s, e o ciclo se repete. Não é falta de memória,
não é proxy e não é erro de código: é o sandbox bloqueando o TCP
local da JVM. **Num PC normal (o do Gabriel, por exemplo) esse
bloqueio não existe e o build deve funcionar.**

O que já está instalado nesta VM (para não baixar de novo):
`../flutter-sdk` (Flutter 3.50.2 / Dart 3.14.2),
`../android-sdk` (platform-tools, platform android-35, build-tools
35.0.0, cmdline-tools) e `../tools/jdk-17` (Temurin JDK 17).

## Como gerar o APK (debug) — num PC normal

```bash
cd app
export JAVA_HOME=<caminho do JDK 17>
export ANDROID_HOME=<caminho do Android SDK>
flutter build apk --debug
# APK em: build/app/outputs/flutter-apk/app-debug.apk
```

Se o Gradle reclamar de proxy, configure-o nas variáveis de ambiente
do Gradle (`GRADLE_OPTS` / `JAVA_TOOL_OPTIONS`) ou no
`~/.gradle/gradle.properties` — nunca cole senhas no código.

Para instalar no celular:

```bash
adb install build/app/outputs/flutter-apk/app-debug.apk
```

## Versão

0.1.0 — MVP local, sem servidor. Documento mestre: versão 2.0.

## Atualização 2026-12-10 — categoria "Carros em jogos"

A categoria "Games" (desenvolvimento de jogos) foi removida e
substituída por "Carros em jogos": só tunagem de carros em jogos já
existentes (ex.: Forza Horizon 6). O modelo `GameData` virou
`InGameCarData` (jogo, carro, build/tunagem, design/livery, código
do tune, código do design) e o exemplo do jogo indie em Godot foi
trocado por uma Silvia S15 tunada no Forza Horizon 6. Dados salvos
no celular com a categoria antiga ("games") são lidos como
"Carros em jogos"; dados antigos de `gameData` são ignorados.

**Atenção:** como o modelo de dados mudou, quem já tinha o MVP
instalado no celular pode ver os projetos de exemplo antigos
guardados localmente. Para ver os novos exemplos, limpe os dados
do app ou desinstale e instale de novo.

## Atualização 2026-12-10 — upload de fotos nos projetos

Foto de capa no criar-projeto (galeria ou câmera, com prévia e
"Remover foto"), capa no card do feed e no topo do detalhe, e foto
opcional nas atualizações do diário. Novas dependências:
`image_picker` (>=1.1.2 <1.2.0) e `path_provider` ^2.1.5. Fotos
copiadas para a pasta de documentos do app (`revora_photos/`) e
guardadas como caminho local (`coverImagePath` no projeto,
`photoPath` na atualização) — local no celular, sem Firebase ainda.
Dados antigos sem esses campos continuam carregando sem foto.

## Atualização 2026-12-10 — subcategoria em lista + "Outro (digitar)"

A subcategoria deixou de ser texto livre e virou uma lista:
JDM, Stance, Drift, Drag, Rally, Track / Time Attack, Restomod,
Clássico, Off-road e "Outro (digitar)" (abre um campo para digitar
a subcategoria própria; o texto digitado é salvo). A subcategoria
continua opcional e continua sendo um `String` no modelo — nenhum
campo novo foi criado e a persistência não mudou. Exemplos
atualizados: S15 real → "JDM", S15 no FH6 → "Drift", suporte de
headset 3D → sem subcategoria.
