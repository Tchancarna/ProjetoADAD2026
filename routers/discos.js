const router = require("express").Router();
// Cria um "router": um mini-conjunto de rotas, que depois se junta ao servidor.

const discosController = require("../controllers/discosController");
// Importa o controller com as funções.

router.route("/discos")
// Define as rotas para o endereço /discos.

    .post((req, res) => discosController.create(req, res))
    // POST /discos -> cria um disco.

    .get((req, res) => discosController.getAll(req, res));
    // GET /discos -> lista todos os discos.

router.route("/discos/:id")
// Rotas para /discos/ALGUMID. ":id" é uma variável que aparece em req.params.id.

    .get((req, res) => discosController.get(req, res))
    // GET /discos/:id -> obtém um disco.

    .put((req, res) => discosController.update(req, res))
    // PUT /discos/:id -> atualiza um disco.

    .delete((req, res) => discosController.delete(req, res));
    // DELETE /discos/:id -> apaga um disco.

module.exports = router;
// Exporta o router.