const { Router } = require("express");
const { checkUserToken } = require("../middlewares");
const institutionsController = require("../controllers/institutions");

const router = Router();

router.get("/mine", checkUserToken, institutionsController.getMine);

module.exports = router;
