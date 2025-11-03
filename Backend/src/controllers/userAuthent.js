const redisClient = require("../config/redis");
const User =  require("../models/user")
const validate = require('../utils/validator');
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');


const register = async (req,res)=>{
    
    try{
        // validate the data;
      validate(req.body); 
      const {firstName, emailId, password}  = req.body;

      req.body.password = await bcrypt.hash(password, 10);
      req.body.role = 'user'
    //
    
     const user =  await User.create(req.body);
     const token =  jwt.sign({_id:user._id , emailId:emailId, role:'user'},process.env.JWT_KEY,{expiresIn: 60*60});
     res.cookie('token',token,{maxAge: 60*60*1000});
     res.status(201).send("User Registered Successfully");
    }
    catch(err){
        res.status(400).send("Error: "+err);
    }
}


const login = async (req,res)=>{

    try{
        const {emailId, password} = req.body;

        // 1. Basic validation (optional, but good practice)
        if(!emailId || !password) {
             // Use return here to stop execution immediately
            return res.status(401).send("Error: Invalid Credentials");
        }

        // 2. Find the user
        const user = await User.findOne({emailId});

        // 3. FIX: Check if the user exists!
        if (!user) {
            return res.status(401).send("Error: Invalid Credentials");
        }

        // 4. FIX: Use 'await' with bcrypt.compare()
        const match = await bcrypt.compare(password, user.password);

        if(!match) {
            return res.status(401).send("Error: Invalid Credentials");
        }

        // Login successful
        const token = jwt.sign({_id:user._id , emailId:emailId, role:user.role},process.env.JWT_KEY,{expiresIn: 60*60});
        res.cookie('token',token,{maxAge: 60*60*1000, httpOnly: true, secure: process.env.NODE_ENV === 'production' }); // Added httpOnly/secure best practices
        res.status(200).send("Logged In Succeessfully");
    }
    catch(err){
        // Only catch unexpected server errors here, not validation/user not found (which are handled above)
        console.error("Login Error:", err);
        res.status(500).send("Error: An unexpected error occurred.");
    }
}


// logOut feature

const logout = async(req,res)=>{

    try{
        const {token} = req.cookies;
        const payload = jwt.decode(token);

        await redisClient.set(`token:${token}`,'Blocked');
        await redisClient.expireAt(`token:${token}`,payload.exp);
    //    Token add kar dung Redis ke blockList
    //    Cookies ko clear kar dena.....

    res.cookie("token",null,{expires: new Date(Date.now())});
    res.send("Logged Out Succesfully");

    }
    catch(err){
       res.status(503).send("Error: "+err);
    }
}





const adminRegister = async(req,res)=>{
    try{
        // validate the data;
    //   if(req.result.role!='admin')
    //     throw new Error("Invalid Credentials");  
      validate(req.body); 
      const {firstName, emailId, password}  = req.body;

      req.body.password = await bcrypt.hash(password, 10);
      
    //agr hma admin bnana h to role mae admin likhna padega
    //nhi lekha to by default user he rahega
    
     const user =  await User.create(req.body);
     const token =  jwt.sign({_id:user._id , emailId:emailId, role:user.role},process.env.JWT_KEY,{expiresIn: 60*60});
     res.cookie('token',token,{maxAge: 60*60*1000});
     res.status(201).send("User Registered Successfully");
    }
    catch(err){
        res.status(400).send("Error: "+err);
    }
}


module.exports = {register, login,logout,adminRegister};