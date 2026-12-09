const router = require("express").Router();

const discosController = require("../controllers/discosController");

// ATENÇÃO À ORDEM: o Express usa a primeira rota que corresponder.
// As rotas fixas (top, ratings, star, search...) têm de vir ANTES de /discos/:id,
// senão "star" ou "search" seriam tratados como se fossem um id.

router.route("/discos")
    .post((req, res) => discosController.create(req, res))
    .get((req, res) => discosController.getAll(req, res));

// Rankings (enunciado: 11, 12, 13)
router.get("/discos/top/:limit", (req, res) => discosController.top(req, res));
router.get("/discos/ratings/:order", (req, res) => discosController.ratings(req, res));
router.get("/discos/star", (req, res) => discosController.star(req, res));

// Endpoints específicos do dataset
router.get("/discos/search", (req, res) => discosController.search(req, res));
router.get("/discos/stats/generos", (req, res) => discosController.statsGeneros(req, res));
router.get("/discos/decada/:decada", (req, res) => discosController.decada(req, res));
router.get("/discos/recomendados/:userId", (req, res) => discosController.recomendados(req, res));

// /discos/:id  ->  um disco pelo _id   OU   /discos/2024 -> avaliados nesse ano (enunciado: 5 e 14)
router.route("/discos/:id")
    .get((req, res) => discosController.getByIdOrYear(req, res))
    .put((req, res) => discosController.update(req, res))
    .delete((req, res) => discosController.delete(req, res));

module.exports = router;