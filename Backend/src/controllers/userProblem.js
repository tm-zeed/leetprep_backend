const Problem = require("../models/problem");
const redisClient = require("../config/redis");

const ALL_QUESTIONS_CACHE_KEY = 'allQuestions';

const createProblem = async (req, res) => {
    // Destructuring to ensure only valid fields are passed to Problem.create()
    const { problemName, questionTag, questionLink, companyName, platformName, solutions } = req.body;

    try {
        // 1. Create and save the new document
        const newProblem = await Problem.create({
            problemName,
            questionTag,
            questionLink,
            companyName,
            platformName,
             solutions,
        });

        // 2. IMPORTANT: Invalidate the cache since data has changed
        // Check if the imported client is ready before attempting DEL
        if (redisClient.isReady) {
            await redisClient.del(ALL_QUESTIONS_CACHE_KEY);
            console.log('Cache invalidated after creation.');
        }

        return res.status(201).json({
            success: true,
            data: newProblem,
            message: 'Problem created successfully!'
        });

    } catch (error) {
        // Handle Mongoose Validation Error (required fields, invalid tags)
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, error: messages.join(', ') });
        }

        // Handle MongoDB Duplicate Key Error (e.g., duplicate problemName or questionLink)
        if (error.code === 11000) {
            const field = Object.keys(error.keyValue);
            return res.status(400).json({ success: false, error: `A duplicate problem was found for field: ${field}` });
        }

        console.error('Error in createProblem:', error);
        return res.status(500).json({ success: false, error: 'Server Error: Could not create the problem.' });
    }
}


const getAllQuestions = async (req, res) => {
    // This function implements Redis caching for fast read performance.
    try {
        // 1. Check Redis Cache first
        if (redisClient.isReady) {
            const cachedData = await redisClient.get(ALL_QUESTIONS_CACHE_KEY);
            if (cachedData) {
                console.log('Serving from Redis Cache.');
                return res.status(200).json({
                    success: true,
                    source: 'cache',
                    count: JSON.parse(cachedData).length,
                    data: JSON.parse(cachedData)
                });
            }
        }
        
        // 2. If Cache Miss, fetch from MongoDB
        const problems = await Problem.find().sort({ createdAt: -1 }); 

        // 3. Store the result in Redis Cache (Set a short expiry time, e.g., 1 hour)
        if (redisClient.isReady && problems.length > 0) {
            // Using EX: 3600 for 1 hour cache time
            await redisClient.set(ALL_QUESTIONS_CACHE_KEY, JSON.stringify(problems), { EX: 3600 });
            console.log('Data stored in Redis Cache.'); 
        }
        
        // 4. Respond to the client
        return res.status(200).json({
            success: true,
            source: 'database',
            count: problems.length,
            data: problems,
        });

    } catch (error) {
        console.error('Error in getAllQuestions:', error);
        return res.status(500).json({ success: false, error: 'Server Error: Could not fetch problems.' });
    }
}


const updateQuestion = async (req, res) => {
    const problemId = req.params.id;
    const problemData = req.body;

    try {
        // 1. Find and update the problem, running validators on the update
        const updatedProblem = await Problem.findByIdAndUpdate(
            problemId,
            problemData,
            {
                new: true, 
                runValidators: true 
            }
        );

        if (!updatedProblem) {
            return res.status(404).json({ success: false, error: `Problem not found with id: ${problemId}` });
        }

        // 2. IMPORTANT: Invalidate the cache since data has changed
        if (redisClient.isReady) {
            await redisClient.del(ALL_QUESTIONS_CACHE_KEY);
            console.log('Cache invalidated after update.');
        }

        return res.status(200).json({
            success: true,
            data: updatedProblem,
            message: 'Problem updated successfully and cache invalidated.'
        });

    } catch (error) {
        // Handle Mongoose Validation Error
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, error: messages.join(', ') });
        }
        
        console.error('Error in updateQuestion:', error);
        return res.status(500).json({ success: false, error: 'Server Error: Could not update problem.' });
    }
}


const deleteQuestion = async (req, res) => {
    const problemId = req.params.id;

    try {
       
        const deletedProblem = await Problem.findByIdAndDelete(problemId);

        if (!deletedProblem) {
            return res.status(404).json({ success: false, error: `Problem not found with id: ${problemId}` });
        }

       
        if (redisClient.isReady) {
            await redisClient.del(ALL_QUESTIONS_CACHE_KEY);
            console.log('Cache invalidated after deletion.');
        }

        
        return res.status(204).send();

    } catch (error) {
        console.error('Error in deleteQuestion:', error);
        return res.status(500).json({ success: false, error: 'Server Error: Could not delete problem.' });
    }
}

module.exports = {createProblem,getAllQuestions,updateQuestion,deleteQuestion};