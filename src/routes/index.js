const { Router } = require('express');
const listEndpoints = require('express-list-endpoints');
const users = require('./users');
const auth = require('./auth');
const groups = require('./groups');
const career = require('./career');
const exams = require('./exams');

const router = Router();

router.use("/users", users);
router.use("/auth", auth);
router.use("/groups", groups);
router.use("/career", career);
router.use("/exams", exams);

const routes = {
    "/users": users,
    "/auth": auth,
    "/career": career,
    "/groups": groups, 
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