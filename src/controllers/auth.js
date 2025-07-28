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
        }).status(200).json({
            name: credentials.name,
            lastName: credentials.lastName,
            email: credentials.email,
            role: credentials.role,
            enLevel: credentials.enLevel,
            frLevel: credentials.frLevel
        })
    }catch (error){
        next(error)
    }
}

const logout = (req,res) => {
    res.clearCookie('accessToken').status(200).json({message:"Logout successful"})
}

const verifyToken = (req,res) => {
    const { user } = req
    if (user){
        return res.json({
            name: user.name,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            enLevel: user.enLevel,
            frLevel: user.frLevel
        })
    }
    else {
        return res.status(400).json({ status: 400, message: "Unauthorized" })
    }
        
}

module.exports = {
    login,
    logout,
    verifyToken
}