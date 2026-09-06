const { Router } = require("express")
const { checkUserToken } = require("../middlewares");
const { examsDataController } = require("../controllers");

const router = Router()

/**
 *  Obtener del ultimo examen contestado
 */
router.get('/last-exams',
    checkUserToken,
    examsDataController.getLastExam    
)

module.exports = router;