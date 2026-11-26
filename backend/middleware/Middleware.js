const User = require("mongoose");


const middleware = async (req,res) => {
    const email = req.body.email;
    const pass = req.body.password;

    if(!email && !pass) {
        return res.status(500).json({
            message:"Invalid email or password"
        })
    }


    return res.status(200).json({
        user:{
            email:email,
            pass:pass,
        }
    })



}

module.exports = {middleware};