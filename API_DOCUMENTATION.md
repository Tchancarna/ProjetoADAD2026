# Documentação da API – Discos e Utilizadores

**Base URL (desenvolvimento):** `http://localhost:3000/api`

Todas as respostas são JSON. Os pedidos com corpo usam `Content-Type: application/json`.

## Paginação

Os endpoints que podem devolver mais de 20 documentos aceitam `?page=` (por omissão 1) e `?limit=` (por omissão 20, máximo 100) e respondem com:

```json
{ "page": 1, "limit": 20, "total": 30, "totalPages": 2, "data": [ ... ] }
```

## Erros

As falhas respondem sempre com `{ "msg": "..." }` e o código HTTP adequado: **400** (dados ou parâmetros inválidos), **404** (não encontrado), **409** (valor duplicado, p. ex. email) e **500** (erro interno).

## Endpoints

A coluna **#** indica o número do requisito no enunciado (`+n` = endpoint adicional escolhido pelo grupo).

### Discos

| # | Método | Endpoint | Descrição | Parâmetros | Respostas |
|---|---|---|---|---|---|
| 3 | POST | `/api/discos` | Adiciona 1 disco (objeto) ou vários (lista). O `id` numérico é atribuído automaticamente se não for enviado. | Corpo JSON (obrigatórios): `titulo`, `artista`, `formato` (Vinil | CD), `genero`, `ano_lancamento`, `numero_faixas`, `estado` (Novo | Usado), `preco_eur`. | 201 criado; 400 dados inválidos; 409 `id` duplicado |
| 1 | GET | `/api/discos` | Lista os discos, com paginação. | Query: `page` (por omissão 1), `limit` (por omissão 20, máx. 100). | 200 `{ page, limit, total, totalPages, data }`; 400 parâmetros inválidos |
| 5 | GET | `/api/discos/:id` | Devolve o disco completo, com `averageScore` e `totalReviews`. | `:id` = `_id` do disco (24 caracteres hexadecimais). | 200 disco; 400 id inválido; 404 não encontrado |
| 9 | PUT | `/api/discos/:id` | Atualiza os campos enviados (o `id` numérico não pode ser alterado). | `:id` = `_id`. Corpo JSON com os campos a alterar. | 200 `{ updatediscos, msg }`; 400; 404 |
| 7 | DELETE | `/api/discos/:id` | Remove o disco. | `:id` = `_id`. | 200 `{ deletediscos, msg }`; 400; 404 |
| 11 | GET | `/api/discos/top/:limit` | Discos com maior média de nota, por ordem decrescente (desempate: mais avaliações). Inclui toda a informação do disco. | `:limit` = tamanho do ranking (1 a 100). Query `page`: se `:limit` > 20, a resposta é paginada de 20 em 20. | 200 `{ limit, page, pageSize, data }` com `averageScore` e `totalReviews`; 400 |
| 12 | GET | `/api/discos/ratings/:order` | Discos ordenados pelo número total de avaliações (inclui discos com 0). | `:order` = `asc` ou `desc`. Query: `page`, `limit`. | 200 paginado, com `totalReviews`; 400 order inválido |
| 13 | GET | `/api/discos/star` | Discos com mais avaliações de 5 estrelas, do que tem mais para o que tem menos. | Query: `page`, `limit`. | 200 paginado, com `fiveStarReviews` |
| 14 | GET | `/api/discos/:ano` | Discos avaliados num determinado ano. É distinguido de `/discos/:id` por ter exatamente 4 dígitos. | `:ano` = 4 dígitos (ex.: 2026). Query: `page`, `limit`. | 200 `{ year, page, ..., data }` com `reviewsInYear` e `averageScoreInYear` |
| +1 | GET | `/api/discos/search` | Pesquisa com filtros combináveis. | Query (todos opcionais): `titulo`, `artista` (texto parcial); `genero`, `formato`, `estado` (texto exato); `ano_min`, `ano_max`; `preco_min`, `preco_max`; `page`, `limit`. | 200 paginado; 400 valor numérico inválido |
| +2 | GET | `/api/discos/stats/generos` | Estatísticas por género: número de discos e preço médio, mínimo e máximo. | Query: `page`, `limit`. | 200 paginado, com `genero`, `totalDiscos`, `precoMedio`, `precoMin`, `precoMax` |
| +3 | GET | `/api/discos/decada/:decada` | Discos lançados numa década (1980 devolve 1980 a 1989). | `:decada` = 4 dígitos terminados em 0. Query: `page`, `limit`. | 200 paginado; 400 década inválida |
| +4 | GET | `/api/discos/recomendados/:userId` | Até 10 discos que o utilizador ainda não avaliou, dos géneros que avaliou com nota 4 ou 5. | `:userId` = `_id` do utilizador. | 200 `{ user, generosPreferidos, total, data }`; 400; 404 |

### Utilizadores

| # | Método | Endpoint | Descrição | Parâmetros | Respostas |
|---|---|---|---|---|---|
| 4 | POST | `/api/users` | Adiciona 1 utilizador (objeto) ou vários (lista). A password, se vier, é guardada com hash. | Corpo JSON: `nome`, `email` (obrigatórios); `idade`, `cidade`, `distrito`, `pais`, `ativo`, `data_registo`, `avaliacoes`, `password`. | 201 `{ user, msg }` ou `{ total, users, msg }`; 400; 409 email duplicado |
| 2 | GET | `/api/users` | Lista os utilizadores, com paginação. | Query: `page`, `limit`. | 200 `{ page, limit, total, totalPages, data }`; 400 |
| 6 | GET | `/api/users/:id` | Devolve o utilizador completo, com `top3Avaliados` (as 3 melhores notas, com os dados do disco). | `:id` = `_id` do utilizador. | 200; 400; 404 |
| 10 | PUT | `/api/users/:id` | Atualiza os campos enviados (as avaliações alteram-se pelo endpoint de review). | `:id`. Corpo: `nome`, `email`, `idade`, `cidade`, `distrito`, `pais`, `ativo`, `password`. | 200; 400; 404; 409 email duplicado |
| 8 | DELETE | `/api/users/:id` | Remove o utilizador (e, com ele, as suas avaliações). | `:id`. | 200; 400; 404 |
| 15 | POST | `/api/users/:id/review/:dataset_id` | Adiciona uma avaliação de um utilizador a um disco. | `:id` = `_id` do utilizador; `:dataset_id` = `_id` do disco (também aceita o `id` numérico). Corpo: `nota` (inteiro 1 a 5, obrigatória), `comentario`, `data` (AAAA-MM-DD, por omissão hoje). | 201 `{ review, user, disco, msg }`; 400 nota/data/id inválidos; 404 utilizador ou disco inexistente |

## Notas

- **`/discos/:id` e `/discos/:ano`:** um `_id` tem 24 caracteres hexadecimais e um ano tem 4 dígitos, por isso a API distingue-os sem ambiguidade.
- **Avaliações:** ficam dentro de cada utilizador (`avaliacoes`, com `item_id` = `id` numérico do disco), tal como no `users.json`.
- **Rotas fixas** (`top`, `ratings`, `star`, `search`, `stats`, `decada`, `recomendados`) são declaradas antes de `/discos/:id`.
