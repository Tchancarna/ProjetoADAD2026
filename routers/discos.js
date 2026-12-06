const router = require("express").Router();

const discosController = require("../controllers/discosController")

router.route("/discos")
.post((req,res)=>discosController.create(req,res));

router.route("/discos").get((req, res)=> discosController.getAll(req, res));

router.route("/discos/:id").get((req, res)=>discosController.get(req,res));


router.route("/discos/:id").delete((req, res)=>discosController.delete(req,res));

router.route("/discos/:id").put((req,res)=> discosController.update(req, res));


module.exports = router;