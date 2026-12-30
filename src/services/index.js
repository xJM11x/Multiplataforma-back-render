const usersService = require("./users");
const authService = require("./auth");
const groupsService = require("./groups");
const careerService = require("./career");
const examsService = require("./exams");
const resourcesService = require("./resources");
const examsDataService = require("./examsData");
const levelsService = require("./levels");
const questionsService = require("./questions");
const invitationsService = require("./invitations");

module.exports = {
    usersService,
    authService,
    groupsService,
    careerService,
    examsService,
    resourcesService,
    examsDataService,
    levelsService,
    questionsService,
    invitationsService
}