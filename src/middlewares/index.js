const checkValidations = require('./checkValidations');
const checkUserToken = require('./checkUserToken');
const checkHasTeacherPrivileges = require('./checkHasTeacherPrivileges');
const checkHasAdminPrivileges = require('./checkHasAdminPrivileges');

module.exports = {
    checkValidations,
    checkUserToken,
    checkHasAdminPrivileges,
    checkHasTeacherPrivileges
}