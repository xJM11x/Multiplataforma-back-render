const { authService } = require("../services")
const {
    toAuthUserResponseDto,
    toAuthProfileResponseDto
} = require("../dtos/auth/auth.mapper");
const { authCookieOptions, refreshCookieOptions } = require("../config");

const setAuthCookies = (res, credentials) => {
    res.cookie('accessToken', credentials.accessToken, authCookieOptions);
    res.cookie('refreshToken', credentials.refreshToken, refreshCookieOptions);
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};
        const credentials = await authService.login(email, password);        
        setAuthCookies(res, credentials);
        return res.status(200).json(toAuthUserResponseDto(credentials));
    }catch (error){
        return next(error);
    }
}

const refresh = async (req, res, next) => {
    try {
        const credentials = await authService.refresh(req.cookies?.refreshToken);
        setAuthCookies(res, credentials);
        return res.status(200).json({ message: "Token refreshed" });
    } catch (error) {
        return next(error);
    }
}

const logout = async (req, res, next) => {
    try {
        await authService.logout(req.cookies?.refreshToken);
        return res
            .clearCookie('accessToken', { ...authCookieOptions, maxAge: 0 })
            .clearCookie('refreshToken', { ...refreshCookieOptions, maxAge: 0 })
            .status(200)
            .json({ message: "Logout successful" });
    } catch (error) {
        return next(error);
    }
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
    refresh,
    logout,
    verifyToken
}