# REVORA — website (sem Flutter)

Versão web standalone do REVORA, a plataforma de projetos do Gabriel.
Só HTML, CSS e JavaScript puro — nenhum código Flutter aqui.

> "Onde projetos ganham vida e histórias são compartilhadas"

## Como abrir

Só abrir o arquivo `index.html` no navegador (duplo clique, ou arrastar para o navegador).
Não precisa instalar nada, nem rodar servidor, nem login.

## O que tem

- **5 abas:** Início (feed), Projetos, Criar, Explorar, Perfil
- **Categorias:** Automotivo, Carros em jogos, Outra — sem desenvolvimento de jogos e sem impressão 3D
- **Projetos de exemplo (2):**
  - Nissan Silvia S15 real — JDM, Em andamento
  - Nissan Silvia S15 — tune de drift no Forza Horizon 6 — Drift, Em andamento, com 2 atualizações no diário
- **Início:** feed + seção "Últimas atualizações" com as atualizações mais recentes do diário de todos os projetos (foto, data, selo de marco; toque abre o projeto)
- **Criar projeto:** nome, categoria, subcategoria em lista (JDM, Stance, Drift, Drag, Rally, Track / Time Attack, Restomod, Clássico, Off-road, Outro (digitar)), descrição, objetivo, status (Em andamento, Pausado, Concluído), progresso de 0 a 100% (controle deslizante) e foto de capa
- **Carros em jogos:** jogo, carro, build/tunagem, design/livery, código do tune e código do design (opcionais)
- **Detalhe do projeto:** foto de capa, barra de progresso, diário com marcos (editar atualização depois de publicada: texto e marco, sem apagar e repostar), galeria de fotos com legenda, exclusão e "Usar como capa", editar projeto, fixar no topo do feed
- **Comunidade:** curtir (com contador), seguir projeto, comentários (adicionar/excluir)
- **Explorar:** busca + filtros por categoria, estilo, status, só os que eu sigo, só com marcos + ordenação (Mais recentes, Mais curtidos, Mais comentados, Mais atualizações)
- **Perfil:** estatísticas (projetos, concluídos, curtidas, comentários, seguindo, fotos) e "Projetos que você segue"

## Dados

Tudo fica salvo no navegador, em `localStorage` (chave `revora_web_v1`).
Sem backend, sem Firebase e sem login — por enquanto. As fotos são guardadas como data URL no localStorage, então fotos muito grandes podem lotar o limite do navegador; prefira fotos menores.

## Arquivos

- `index.html` — estrutura da página e das 5 abas
- `styles.css` — tema escuro (#0E0F13, laranja #FF5A1F)
- `app.js` — toda a lógica: projetos, diário, galeria, curtidas, comentários, filtros
- `README.md` — este arquivo

## Próximos passos (quando o Gabriel quiser)

- Login / Firebase (para os projetos e fotos irem para a nuvem e aparecerem no celular também)
- Revista / Capa da Semana
- Laboratório automotivo (peças, potência, orçamento)
