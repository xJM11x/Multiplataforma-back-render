const usersRepository = require('./users');
const groupsRepository = require("./groups");
const careerRepository = require('./career');
const questionsRepository = require('./questions');
const examRepository = require('./exams');
const resourcesRepository = require('./resources');
const levelsRepository = require('./levels');
const examsDataRepository = require('./examsData');
const institutionsRepository = require('./institutions');
const invitationsRepository = require('./invitations');

module.exports = {
    usersRepository,
    groupsRepository,
    careerRepository,
    examRepository,
    questionsRepository,
    resourcesRepository,
    levelsRepository,
    examsDataRepository,
    institutionsRepository,
    invitationsRepository
}