const { Router } = require('express');
const listEndpoints = require('express-list-endpoints');
const users = require('./users');
const groups = require('./groups');
const auth = require('./auth');
const exams = require('./exams');

const router = Router();

router.use("/users", users);
router.use("/groups",groups);
router.use("/auth", auth);
router.use("/exams", exams);

const routes = {
    "/users": users,
    "/groups": groups,
    "/auth": auth,
    "/exams": exams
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