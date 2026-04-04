const { Router } = require('express');
const listEndpoints = require('express-list-endpoints');
const users = require('./users');
const auth = require('./auth');

const router = Router();

router.use("/users", users);
router.use("/auth", auth);

const routes = {
    "/users": users,
    "/auth": auth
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