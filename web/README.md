# REVORA — website (sem Flutter)

Versão web standalone do REVORA, a plataforma de projetos do Gabriel.
Só HTML, CSS e JavaScript puro — nenhum código Flutter aqui.

> "Onde projetos ganham vida e histórias são compartilhadas"

## Como abrir

Só abrir o arquivo `index.html` no navegador (duplo clique, ou arrastar para o navegador).
Não precisa instalar nada, nem rodar servidor.
Sem login, funciona só com localStorage. Com login (aba Perfil), sincroniza com o Firebase.

> **Firebase — projeto REVORA (revora-a7336, plano Spark grátis, região southamerica-east1):**
> Authentication (e-mail/senha e Google) e Cloud Firestore já estão ligados no console.
> **Sem Cloud Storage** — o Firebase passou a exigir upgrade pago (Blaze) para o Storage,
> e o Gabriel não vai pagar nada. Por isso as fotos continuam **só no navegador** (localStorage);
> na sincronização, só vão para a nuvem as fotos com URL http(s) (ex.: capa de exemplo do Unsplash).
> Fotos locais (data URL) nunca saem do navegador.
>
> **Configuração do Firebase (1 vez):** copie `firebase-config.example.js` para
> `firebase-config.js` (no mesmo diretório) e preencha a `apiKey` com a chave real do projeto
> (Firebase Console → Project settings → Your apps → REVORA web). O arquivo
> `firebase-config.js` está no `.gitignore` e **nunca vai para o git** — sem ele, o site
> continua funcionando só com localStorage e o login fica desativado (com um aviso no Perfil).
> A apiKey do Firebase Web é um identificador público do cliente (o acesso real é controlado
> pelas regras do Firestore + Authentication, não pela chave), mas o GitHub sinaliza chaves do
> Google commitadas — por isso ela saiu do código commitado.

## O que tem

- **6 abas:** Início (feed), Projetos, Criar, Explorar, Avisos, Perfil
- **Categorias:** Automotivo, Carros em jogos, Outra — sem desenvolvimento de jogos e sem impressão 3D
- **Projetos de exemplo (2):**
  - Nissan Silvia S15 real — JDM, Em andamento
  - Nissan Silvia S15 — tune de drift no Forza Horizon 6 — Drift, Em andamento, com 2 atualizações no diário
- **Início:** feed + seção "Revista — Capa da semana" com o projeto votado de cada categoria nesta semana + seção "Últimas atualizações" com as atualizações mais recentes do diário de todos os projetos (foto, data, selo de marco; toque abre o projeto)
- **Revista / Capa da semana:** na página de cada projeto, o botão "Votar capa da semana" — um voto por categoria por semana; votar em outro projeto da mesma categoria move o voto, votar de novo no mesmo remove o voto. O projeto votado ganha o selo "📰 Capa da semana" nos cards e na página dele, e aparece na seção Revista do Início. Os votos zeram toda segunda-feira.
- **Avisos:** aba nova com as atualizações mais recentes do diário dos projetos que você segue; o selo com o número de avisos não lidos na aba some quando a aba é aberta
- **Login / Firebase:** na aba Perfil — entrar com e-mail/senha, criar conta, ou entrar com Google; mostra o usuário logado, botão "Sincronizar agora", última sincronização e "Sair". Ao logar, os projetos locais sobem para o Firestore e os projetos da nuvem (seus + públicos de outros) descem para o navegador. Sem login, tudo continua só em localStorage. O login com Google pode ser bloqueado ao abrir o arquivo direto (file://) — nesse caso, use o site hospedado ou um servidor local.
- **Privacidade:** projeto **privado por padrão** — na criação/edição tem "Quem pode ver o projeto" (Privado / Público), e os cards mostram o selo 🔒 Privado ou 🌐 Público. Projetos privados só aparecem para o dono, mesmo na nuvem.
- **Criar projeto:** nome, categoria, subcategoria em lista (JDM, Stance, Drift, Drag, Rally, Track / Time Attack, Restomod, Clássico, Off-road, Outro (digitar)), descrição, objetivo, status (Em andamento, Pausado, Concluído), progresso de 0 a 100% (controle deslizante) e foto de capa
- **Carros em jogos:** jogo, carro, build/tunagem, design/livery, código do tune e código do design (opcionais)
- **Detalhe do projeto:** foto de capa, barra de progresso, diário com marcos (editar atualização depois de publicada: texto e marco, sem apagar e repostar), galeria de fotos com legenda, exclusão e "Usar como capa", editar projeto, fixar no topo do feed
- **Arrastar e soltar fotos:** dá para arrastar uma foto do computador direto para a foto de capa, para a galeria ou para a foto do diário — o campo fica com contorno tracejado laranja enquanto arrasta, e soltar a foto em qualquer outro lugar da página mostra um aviso "Solte a foto aqui" e manda a foto para o campo de foto ativo (capa na aba Criar, galeria na página do projeto). Arquivos que não são imagem são recusados com uma mensagem no campo. Clicar para escolher a foto continua funcionando do mesmo jeito; o navegador nunca abre a foto solta.
- **Comunidade:** curtir (com contador), seguir projeto, comentários (adicionar/excluir)
- **Explorar:** busca + filtros por categoria, estilo, status, só os que eu sigo, só com marcos, só os salvos e só categorias que eu sigo + ordenação (Mais recentes, Mais curtidos, Mais comentados, Mais atualizações)
- **Salvar projetos:** na página de cada projeto, o botão "Salvar"/"Salvo"; o projeto salvo ganha o selo "🔖 Salvo" nos cards, aparece na seção "Projetos salvos" do Perfil e pode ser filtrado no Explorar ("Só os salvos"). Com login, os salvos sincronizam com a nuvem (documento do usuário).
- **Seguir categorias:** no Perfil, toque numa categoria (Automotivo, Carros em jogos ou Outra) para seguir ou deixar de seguir; no Explorar, o filtro "Só categorias que eu sigo" mostra só os projetos das categorias seguidas. Com login, as categorias seguidas sincronizam com a nuvem.
- **Perfil completo:** botão "Editar perfil" — nome, cidade, bio, interesses e foto de perfil (clique para escolher ou arrastar e soltar, igual às outras fotos). Com login, o perfil sincroniza com a nuvem (a foto local fica só no navegador, igual às outras fotos).
- **Conquistas:** no Perfil, 6 conquistas ganhas só com atividade real — primeiro projeto criado, primeira atualização no diário, primeira foto adicionada, primeiro projeto seguido, capa da semana (um projeto seu como capa) e projeto concluído. Cada uma aparece como ganha (🏆) ou bloqueada (🔒).
- **Revista — Histórico de capas:** no Início, abaixo da Capa da semana, a lista das capas das semanas anteriores, uma por categoria, com a semana e o projeto. Quando a semana vira (segunda-feira), a capa da semana que passou entra no histórico; nada é inventado — só entram capas que realmente venceram a votação.

## Dados

Sem login: tudo fica salvo no navegador, em `localStorage` (chave `revora_web_v1`).
Com login: projetos, diário, comentários, curtidas, seguidos e votos da capa sincronizam com o
Cloud Firestore (projeto `revora-a7336`, coleções `projects` e `users/{uid}`), e voltam para o
navegador ao logar em outro aparelho. Também sincronizam no documento do usuário (`users/{uid}`):
projetos salvos, categorias seguidas, perfil (nome, cidade, bio, interesses), histórico de capas e
conquistas. As fotos são guardadas como data URL no localStorage, então
fotos muito grandes podem lotar o limite do navegador; prefira fotos menores. Fotos locais não vão
para a nuvem — só as com URL http(s) são sincronizadas.
Só são guardados na nuvem: nome, e-mail de login e os dados dos projetos. Nada de senha (ela fica
só no Firebase Authentication), localização ou contatos.

## Segurança — passos manuais no Firebase Console (fazer 1 vez)

1. **Regras do Firestore:** Firebase Console → Firestore Database → Regras → colar o conteúdo
   inteiro do arquivo `../firestore.rules` (na raiz do repositório) → **Publicar**.
   Sem isso, o banco fica com as regras padrão (que negam tudo) ou aberto.
   As regras garantem: projeto privado só o dono lê; só o dono cria/edita/apaga os próprios
   projetos; só usuário logado pode curtir, comentar, seguir e votar; ninguém vota, comenta ou
   curte por outra pessoa (o `uid` da ação tem que ser o do login); nome/descrição/status/progresso
   são validados.
2. **Domínios autorizados:** Firebase Console → Authentication → Settings → Authorized domains →
   conferir que o domínio onde o site vai ficar hospedado está na lista (para o login com Google
   funcionar fora do `localhost`). Abrir o arquivo direto (`file://`) não é um domínio autorizado:
   o login com Google pode falhar aí; e-mail/senha funciona.
3. **Cloud Storage — NÃO habilitar:** exige upgrade pago (Blaze). Não fazer upgrade, não cadastrar
   cartão. As fotos continuam locais por enquanto.
4. **(Opcional) Firestore → Índices:** se aparecer um erro pedindo índice composto ao sincronizar,
   o próprio Firebase mostra um link para criar o índice — é só clicar no link.

## Arquivos

- `index.html` — estrutura da página e das 6 abas (+ scripts do Firebase via CDN e `firebase-config.js`)
- `styles.css` — tema escuro (#0E0F13, laranja #FF5A1F)
- `app.js` — toda a lógica: projetos, diário, galeria, curtidas, comentários, filtros, login e sincronização Firebase (lê a config de `window.FIREBASE_CONFIG`; sem ela, segue só com localStorage)
- `firebase-config.example.js` — modelo da configuração do Firebase, com `apiKey: 'COLE_SUA_API_KEY_AQUI'` (vai para o git)
- `firebase-config.js` — configuração real do Firebase (**não vai para o git** — está no `.gitignore`; crie a partir do exemplo)
- `README.md` — este arquivo
- `../firestore.rules` — regras de segurança do Firestore (colar no console, ver acima)
- `../firebase/config.json` — identificação do projeto Firebase (sem apiKey)

## Próximos passos (quando o Gabriel quiser)

- Fotos na nuvem — só com Cloud Storage, que hoje exige Blaze pago; sem pagar, ficam locais
- Laboratório automotivo (peças, potência, orçamento)
