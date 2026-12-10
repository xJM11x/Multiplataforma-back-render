const { Router } = require("express");
const { careerController } = require("../controllers");
const { checkUserToken, checkHasAdminPrivileges, checkHasTeacherPrivileges } = require("../middlewares");

const router = Router();

router.post('/', 
    checkUserToken,
    checkHasAdminPrivileges,
    careerController.add
)

router.get('/',
    checkUserToken,
    checkHasTeacherPrivileges,
    careerController.getAll
)

router.delete('/:id',
    checkUserToken,
    checkHasAdminPrivileges,
    careerController.removeCareer
)

router.put('/:id',
    checkUserToken,
    checkHasAdminPrivileges,
    careerController.updateCareer
)

module.exports = router;