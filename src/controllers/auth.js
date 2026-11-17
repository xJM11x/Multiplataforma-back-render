const { authService } = require("../services")
const {
    toAuthUserResponseDto,
    toAuthProfileResponseDto
} = require("../dtos/auth/auth.mapper");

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
        }).status(200).json(toAuthUserResponseDto(credentials))
    }catch (error){
        next(error)
    }
}

const logout = (req,res) => {
    res.clearCookie('accessToken').status(200).json({message:"Logout successful"})
}

/*
* Obtiene los datos del token que se guarda en la cookie por medio del middleware
*/
const verifyToken = (req,res) => {        
    const { user } = req;
    
    if (user){
        return res.json(toAuthProfileResponseDto(user))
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