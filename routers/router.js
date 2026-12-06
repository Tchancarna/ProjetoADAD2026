const router = require("express").Router();
// Cria o router principal, que junta todos os outros.

// discos router
const discosRouter = require("./discos");
// "./" significa "na mesma pasta". Importa routers/discos.js.

router.use("/", discosRouter);
// Liga as rotas de discos a este router, na raiz "/".

// Users router
const userRouter = require("./users");
// Importa routers/users.js.

router.use("/", userRouter);
// Liga as rotas de utilizadores.

module.exports = router;
// Exporta, e o app.js usa-o com app.use("/api", routes).