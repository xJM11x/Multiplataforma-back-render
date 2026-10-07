const { Router } = require("express")
const { examsController, resourcesController } = require("../controllers")
const { checkHasTeacherPrivileges, checkUserToken, checkHasAdminPrivileges } = require("../middlewares");
const upload = require("../middlewares/multer");

const router = Router()

/**
 * Escuchar audio
 */
router.post('/listenAudio',
    checkUserToken,
    resourcesController.listenAudio
);

/**
 * Resource por seccion
 */
router.post('/section',
    checkUserToken,
    checkHasTeacherPrivileges,
    resourcesController.getResourcesBySection
);

router.get('/:resourceId',
    checkUserToken,
    checkHasTeacherPrivileges,
    resourcesController.getResourceById
);

router.put(
    "/replace/:id",
    upload.uploadResource.single("audio"),
    resourcesController.editResource
);

router.post(
    "/add",
    upload.uploadResource.single("audio"),
    resourcesController.addResource
);


module.exports = router;