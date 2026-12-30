const { Router } = require('express');
const listEndpoints = require('express-list-endpoints');
const users = require('./users');
const auth = require('./auth');
const groups = require('./groups');
const career = require('./career');
const exams = require('./exams');
const resources = require('./resources');
const examsData = require('./examsData');
const levels = require('./levels');
const questions = require('./questions');
const institutions = require('./institutions');

const router = Router();

router.use("/users", users);
router.use("/auth", auth);
router.use("/groups", groups);
router.use("/career", career);
router.use("/exams", exams);
router.use("/resources", resources);
router.use("/examsData", examsData);
router.use("/levels", levels);
router.use("/questions", questions);
router.use("/institutions", institutions);

const routes = {
    "/users": users,
    "/auth": auth,
    "/career": career,
    "/groups": groups, 
    "/exams": exams,
    "/resources": resources,
    "/examsData": examsData,
    "/levels": levels,
    "/questions": questions,
    "/institutions": institutions
}

Object.entries(routes).forEach(([path, handler]) => {
    listEndpoints(handler).forEach(route => {
        route.methods.forEach(method => {
            console.log(`- ${method.toUpperCase()}   \t api${path}${route.path}`)
        })
    })
    console.log("")
});

module.exports = router; 