import {ApiResponse} from "../utils/api-response.js";
import {asyncHandler} from "../utils/async-handler.js";
// const healthCheck = async(req, res) => {
//    try {
//     const user = await getUserFromDB(); // Example function to get user data from the database
//     res.status(200)
//     .json(new ApiResponse.success(200,"Server is running"))
    
//    } catch (error) {
//     next(error);
    
//    }
// }
import logger from "../utils/logger.js";    
const healthCheck = asyncHandler(async(req, res) => {
    logger.info("Health check requested");
    res.status(200)
    .json(new ApiResponse(200,{message: "Server is running"}))
});

export {healthCheck}