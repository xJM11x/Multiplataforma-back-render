const create = async (req, res) => {
    const { plate, name, email, password, passwordConfirmation, lastName, role } = req.body;

    if (password !== passwordConfirmation){
        return res.status(400).json({ status:400, message: "Password do not match"});
    }
    if (!plate || !name || !email || !password || !lastName){
        return res.status(400).json({ status:400, message: "All fields are required"});
    }

    try{
        const credentials = await user
    }
}