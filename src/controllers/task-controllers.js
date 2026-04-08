import { User } from "../models/user-models.js";
import { Project } from "../models/project-models.js";
import { Task } from "../models/task-models.js";
import { Subtask } from "../models/subtask-models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { Mongoose } from "mongoose";


const getTasks = asyncHandler(async (req, res) => {

});

const createTask = asyncHandler(async (req, res) => {
    
});

const getTaskById = asyncHandler(async (req, res) => {
    
});


const updateTask = asyncHandler(async (req, res) => {
    
});

const deleteTask = asyncHandler(async (req, res) => {
    
});

const createSubTask = asyncHandler(async (req, res) => {
    
});

const updateSubTask = asyncHandler(async (req, res) => {
    
});

const deleteSubTask = asyncHandler(async (req, res) => {
    
});

export {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
  createSubTask,
  updateSubTask,
  deleteSubTask
} from "./project-controllers.js";