const checkValidations = require('./checkValidations');
const checkUserToken = require('./checkUserToken');
const checkHasTeacherPrivileges = require('./checkHasTeacherPrivileges');
const checkHasAdminPrivileges = require('./checkHasAdminPrivileges');
const requireInstitutionAccess = require('./requireInstitutionAccess');
const multer = require('./multer')

module.exports = {
    checkValidations,
    checkUserToken,
    checkHasAdminPrivileges,
    checkHasTeacherPrivileges,
    requireInstitutionAccess,
    multer
}