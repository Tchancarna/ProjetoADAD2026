require("dotenv").config(); // Lê o ficheiro .env e disponibiliza os valores em process.env.
// Tem de ser a primeira linha, para o resto do código já ter acesso a eles.

const express = require("express"); // Importa o Express, que cria o servidor web.

const cors = require("cors");// Importa o CORS, que permite pedidos vindos de outros sites/endereços.

const app = express(); // Cria a aplicação (o servidor). A variável "app" representa-o.

app.use(cors()); // Ativa o CORS em todas as rotas.

app.use(express.json());
// Permite ao servidor entender o corpo (body) dos pedidos quando vem em JSON.
// Sem isto, req.body seria "undefined".

// DB connection
const conn = require("./db/config");
// Importa a função de ligação à base de dados que criámos antes.

conn();
// Executa essa função e liga ao MongoDB.

// Routers
const routes = require("./routers/router");
// Importa o ficheiro que reúne todas as rotas.

app.use("/api", routes);
// Todas as rotas começam por /api. Exemplo: /api/discos.

const PORT = process.env.PORT || 3000;
// Usa a porta do .env. Se não existir, usa 3000 ("||" significa "ou").

app.listen(PORT, function () {
// Põe o servidor à escuta de pedidos nessa porta.

    console.log(`Projecto Final de ADAD! A correr na porta ${PORT}`);
    // Mensagem no terminal quando o servidor arranca.
});