import {body} from 'express-validator';
import { AvailableUserRoles } from '../utils/constants.js';


const userRegisterValidator = ()=>{
    return [
        body("username").trim().notEmpty().withMessage("Username is required"),
        body("email").trim().isEmail().withMessage("Invalid email address").notEmpty().withMessage("Email is required"),
        body("password").trim().isLength({ min: 6 }).withMessage("Password must be at least 6 characters long"),
    ];
}

const userLoginValidator = ()=>{
    return [
        body("email").trim().isEmail().withMessage("Invalid email address"),
        body("password").trim().notEmpty().withMessage("Password is required"),
    ];
}

const userChangeCurrentPasswordValidator = ()=>{
    return [
        body("oldPassword").trim().notEmpty().withMessage("Old password is required"),
        body("newPassword").trim().notEmpty().withMessage("New password is required").isLength({ min: 6 }).withMessage("New password must be at least 6 characters long"),
    ];
}

const userForgotPasswordValidator = ()=>{
    return [
        body("email").trim().isEmail().withMessage("Invalid email address").notEmpty().withMessage("Email is required"),
    ];
}

const userResetPasswordValidator = ()=>{
    return [
       
        body("newPassword").trim().notEmpty().withMessage("New password is required").isLength({ min: 6 }).withMessage("New password must be at least 6 characters long"),
    ];
}

const projectCreateValidator = ()=>{
    return [
        body("name").trim().notEmpty().withMessage("Project name is required"),
        body("description").trim().optional(),
    ];
}

const addMemberToProjectValidator = ()=>{
    return [
        body("email").trim().isEmail().withMessage("Invalid email address").notEmpty().withMessage("Email is required"),
        body("role").trim().notEmpty().withMessage("Role is required").isIn(AvailableUserRoles).withMessage("Invalid role"),
    ];
}

export{
    userRegisterValidator,
    userLoginValidator,
    userChangeCurrentPasswordValidator,
    userForgotPasswordValidator,
    userResetPasswordValidator,
    projectCreateValidator,
    addMemberToProjectValidator
}