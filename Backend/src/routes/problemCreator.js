const express  = require('express');
const problemRouter = express.Router();
const adminMiddleware = require("../middleware/adminMiddleware");
const userMiddleware = require("../middleware/userMiddleware");
const {createProblem,getAllQuestions,updateQuestion,deleteQuestion} = require("../controllers/userProblem")

problemRouter.post("/create",adminMiddleware,createProblem);
problemRouter.get("/",userMiddleware,getAllQuestions);
problemRouter.patch("/:id",adminMiddleware,updateQuestion);
problemRouter.delete("/:id",adminMiddleware,deleteQuestion);


module.exports = problemRouter;

//hello