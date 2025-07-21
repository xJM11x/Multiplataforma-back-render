const { authService } = require("../services")

const login = async (req, res, next) => {
    if (!req.body){
        next("Undefined")
    }
    const { email, password } = req.body

    try {
        const credentials = await authService.login(email, password);

        res.cookie('accessToken', credentials.accessToken, {
            httpOnly: true, //The cookie can only be accesed in the server
            // sameSite: 'strict' //Only can access in the domain
        }).status(200).json(credentials)
    }catch(error){
        next(error)
    }
}

module.exports = {
    login
}