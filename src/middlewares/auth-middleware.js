import {User } from "../models/user-models.js";
import { ProjectMember } from "../models/projectmember-models.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import jwt from "jsonwebtoken";
import { mongoose } from "mongoose";


export const verifyJWT = asyncHandler(async (req, res, next) => {
    const token=req.cookies?.accessToken || 
    req.headers.authorization?.replace("Bearer ", "");

    if(!token) {
        throw new ApiError(401, "Unauthorized, token not found");
    }

    try {
        const decodedToken=jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user=await User.findById(decodedToken?._id).select
        ("-password -refreshToken -emailVerificationToken -emailVerificationExpiry ");


        if(!user) {
            throw new ApiError(401, " invalid access token");
        }
        req.user=user;
        next();
    } catch (error) {
        throw new ApiError(401, "invalid access token");
    }





});
 

export const validateProjectPermission =(roles=[])=>{
       return  asyncHandler(async (req, res, next) => {
            const { projectId } = req.params;
            const userId=req.user._id;

            if(!projectId) {
                throw new ApiError(400, "Project ID is required");
            }
        
    const project =await ProjectMember.findOne({
        project: new mongoose.Types.ObjectId(projectId),
        user: new mongoose.Types.ObjectId(userId)
    });

    if(!project) {
        throw new ApiError(400, "You are not a member of this project");
    }

    const givenRole = project.role;
    req.user.role = givenRole;
    if(!roles.includes(givenRole)) {
        throw new ApiError(403, "Forbidden, insufficient permissions");}
        
        next();
});

}