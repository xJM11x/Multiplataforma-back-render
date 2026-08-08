const { Router } = require("express")
const { examsController, resourcesController } = require("../controllers")
const { checkHasTeacherPrivileges, checkUserToken } = require("../middlewares")

const router = Router()

/**
 * Crear examen
 */
router.post('/listenAudio',
    checkUserToken,
    resourcesController.listenAudio
)

module.exports = router;