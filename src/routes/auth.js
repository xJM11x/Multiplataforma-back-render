const { Router } = require("express")
const { authController } = require("../controllers")
const checkUserToken = require("../middlewares/checkUserToken")

const router = Router()

router.post('/login', authController.login);

router.post('/logout', authController.logout);

router.get('/verify', 
    checkUserToken,
    authController.verifyToken);

module.exports = router;