const usersController = require('./users');
const authController = require('./auth');
const groupsController = require('./groups');
const careerController = require('./career');
const examsController = require('./exams');
const resourcesController = require('./resources');
const examsDataController = require('./examsData');
const levelsController = require('./levels');
const questionsController = require('./questions');
const institutionsController = require('./institutions');
const invitationsController = require('./invitations');

module.exports = {
    usersController,
    authController,
    groupsController,
    careerController,
    examsController,
    resourcesController,
    examsDataController,
    levelsController,
    questionsController,
    institutionsController,
    invitationsController
}