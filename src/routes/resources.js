const { Router } = require("express")
const { examsController, resourcesController } = require("../controllers")
const { checkHasTeacherPrivileges, checkUserToken, checkHasAdminPrivileges } = require("../middlewares");
const upload = require("../middlewares/multer");

const router = Router()
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");
const checkHasSuperAdminPrivileges = require("../middlewares/checkHasSuperAdminPrivileges");

router.use(checkUserToken, requireInstitutionAccess);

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
    checkUserToken,
    checkHasSuperAdminPrivileges,
    upload.uploadResource.single("audio"),
    resourcesController.editResource
);

router.delete(
    "/:id",
    checkUserToken,
    checkHasSuperAdminPrivileges,
    resourcesController.deleteResource
);

router.post(
    "/add",
    checkUserToken,
    checkHasSuperAdminPrivileges,
    upload.uploadResource.single("audio"),
    resourcesController.addResource
);


module.exports = router;