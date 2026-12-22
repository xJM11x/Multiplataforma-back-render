const { Router } = require("express");
const { checkUserToken } = require("../middlewares");
const institutionsController = require("../controllers/institutions");
const { body } = require("express-validator");
const checkValidations = require("../middlewares/checkValidations");
const checkHasSuperAdminPrivileges = require("../middlewares/checkHasSuperAdminPrivileges");

const router = Router();

router.get("/mine", checkUserToken, institutionsController.getMine);

router.use(checkUserToken, checkHasSuperAdminPrivileges);

router.get("/", institutionsController.getAll);

router.post(
    "/",
    body("slug").trim().isLength({ min: 2, max: 80 }).matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    body("name").trim().isLength({ min: 2, max: 160 }),
    checkValidations,
    institutionsController.create
);

router.put(
    "/:id",
    body("slug").optional().trim().isLength({ min: 2, max: 80 }).matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    body("name").optional().trim().isLength({ min: 2, max: 160 }),
    checkValidations,
    institutionsController.update
);

router.delete("/:id", institutionsController.deactivate);

module.exports = router;
