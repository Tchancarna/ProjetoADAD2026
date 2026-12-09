require("dotenv").config();

const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

// No Express 5, se o pedido não tiver corpo, req.body fica "undefined".
// Garantimos que é sempre um objeto, para os controladores não rebentarem.
app.use((req, res, next) => {
    if (req.body === undefined) req.body = {};
    next();
});

// DB connection
const conn = require("./db/config");
conn();

// Routers
const routes = require("./routers/router");
app.use("/api", routes);

// Rota que não existe -> 404 em JSON
app.use((req, res) => {
    res.status(404).json({ msg: "Rota não encontrada." });
});

// Erros que acontecem antes dos controladores (ex.: JSON mal escrito no corpo)
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ msg: "JSON inválido no corpo do pedido." });
    }
    console.log(err);
    res.status(err.status || 500).json({ msg: "Erro interno do servidor." });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, function () {
    console.log(`Projecto Final de ADAD! A correr na porta ${PORT}`);
});