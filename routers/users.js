const router = require("express").Router();

const userController = require("../controllers/userController");

router.route("/users")
    .post((req, res) => userController.create(req, res))
    .get((req, res) => userController.getAll(req, res));

// Adicionar uma review (enunciado: 15)
router.post("/users/:id/review/:dataset_id", (req, res) => userController.addReview(req, res));

router.route("/users/:id")
    .get((req, res) => userController.get(req, res))
    .put((req, res) => userController.update(req, res))
    .delete((req, res) => userController.delete(req, res));

module.exports = router;