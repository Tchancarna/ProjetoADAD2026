const router =  require("express").Router();

// discos router

const discosRouter = require("./discos");

router.use("/", discosRouter);

// Users router

const userRouter = require("./users");
router.use("/",userRouter);

module.exports = router;