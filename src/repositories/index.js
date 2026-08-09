const usersRepository = require('./users');
const groupsRepository = require("./groups");
const careerRepository = require('./career');
const questionsRepository = require('./questions');
const examRepository = require('./exams');
const resourcesRepository = require('./resources');

module.exports = {
    usersRepository,
    groupsRepository,
    careerRepository,
    examRepository,
    questionsRepository,
    resourcesRepository
}