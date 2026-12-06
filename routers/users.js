const router = require("express").Router();
// Cria o router dos utilizadores.

const userController = require("../controllers/userController");
// Importa o controller dos utilizadores.

router.route("/users")
    .post((req, res) => userController.create(req, res))
    // POST /users -> cria um utilizador.

    .get((req, res) => userController.getAll(req, res));
    // GET /users -> lista todos.

router.route("/users/:id")
    .get((req, res) => userController.get(req, res))
    // GET /users/:id -> obtém um.

    .put((req, res) => userController.update(req, res))
    // PUT /users/:id -> atualiza.

    .delete((req, res) => userController.delete(req, res));
    // DELETE /users/:id -> apaga.

module.exports = router;