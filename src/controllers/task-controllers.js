import { User } from "../models/user-models.js";
import { Project } from "../models/project-models.js";
import { Task } from "../models/task-models.js";
import { SubTask } from "../models/subtask-models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import logger from "../utils/logger.js";

// 📄 Get all tasks
const getTasks = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  logger.info(`Fetching tasks for project: ${projectId}`);

  const project = await Project.findById(projectId);
  if (!project) {
    logger.warn(`Project not found: ${projectId}`);
    throw new ApiError(404, "Project not found");
  }

  const tasks = await Task.find({ project: projectId })
    .populate("assignedTo", "avatar username fullName");

  return res
    .status(200)
    .json(new ApiResponse(200, tasks, "Tasks fetched successfully"));
});

// 🆕 Create task
const createTask = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, status } = req.body;
  const { projectId } = req.params;

  logger.info(`Create task request in project: ${projectId}`);

  const project = await Project.findById(projectId);
  if (!project) {
    logger.warn(`Project not found: ${projectId}`);
    throw new ApiError(404, "Project not found");
  }

  const files = req.files || [];

  const attachments = files.map((file) => ({
    url: `${process.env.SERVER_URL}/images/${file.originalname}`,
    mimetype: file.mimetype,
    size: file.size,
  }));

  const task = await Task.create({
    title,
    description,
    project: projectId,
    assignedTo: assignedTo || undefined,
    status,
    assignedBy: req.user._id,
    attachments,
  });

  logger.info(`Task created: ${task._id}`);

  return res
    .status(201)
    .json(new ApiResponse(201, task, "Task created successfully"));
});

// 🔍 Get task by ID
const getTaskById = asyncHandler(async (req, res) => {
  const { taskId } = req.params;

  logger.info(`Fetching task: ${taskId}`);

  const task = await Task.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(taskId) } },
    {
      $lookup: {
        from: "users",
        localField: "assignedTo",
        foreignField: "_id",
        as: "assignedTo",
      },
    },
    {
      $lookup: {
        from: "subtasks",
        localField: "_id",
        foreignField: "task",
        as: "subtasks",
      },
    },
    {
      $addFields: {
        assignedTo: { $arrayElemAt: ["$assignedTo", 0] },
      },
    },
  ]);

  if (!task || task.length === 0) {
    logger.warn(`Task not found: ${taskId}`);
    throw new ApiError(404, "Task not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, task[0], "Task fetched successfully"));
});

// ✏️ Update task
const updateTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { title, description, assignedTo, status, attachments } = req.body;

  logger.info(`Update task request: ${taskId}`);

  const task = await Task.findById(taskId);
  if (!task) {
    logger.warn(`Task not found: ${taskId}`);
    throw new ApiError(404, "Task not found");
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;

  if (assignedTo !== undefined) {
    task.assignedTo = assignedTo || undefined;
  }

  const files = req.files || [];

  if (files.length > 0) {
    const newAttachments = files.map((file) => ({
      url: `${process.env.SERVER_URL}/images/${file.originalname}`,
      mimetype: file.mimetype,
      size: file.size,
    }));
    task.attachments = (task.attachments || []).concat(newAttachments);
  } else if (attachments !== undefined) {
    task.attachments = attachments;
  }

  await task.save();

  logger.info(`Task updated: ${taskId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, task, "Task updated successfully"));
});

// 🗑️ Delete task
const deleteTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;

  logger.info(`Delete task request: ${taskId}`);

  const task = await Task.findById(taskId);
  if (!task) {
    logger.warn(`Task not found: ${taskId}`);
    throw new ApiError(404, "Task not found");
  }

  await SubTask.deleteMany({ task: task._id });
  await task.deleteOne();

  logger.info(`Task and subtasks deleted: ${taskId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Task deleted successfully"));
});

// ➕ Create subtask
const createSubTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { title, description, status } = req.body;

  logger.info(`Create subtask for task: ${taskId}`);

  const task = await Task.findById(taskId);
  if (!task) {
    logger.warn(`Parent task not found: ${taskId}`);
    throw new ApiError(404, "Parent task not found");
  }

  const subtask = await SubTask.create({
    title,
    description,
    status,
    task: taskId,
    createdBy: req.user._id,
  });

  logger.info(`Subtask created: ${subtask._id}`);

  return res
    .status(201)
    .json(new ApiResponse(201, subtask, "Subtask created successfully"));
});

// ✏️ Update subtask
const updateSubTask = asyncHandler(async (req, res) => {
  const { subTaskId } = req.params;
  const { title, description, status } = req.body;

  logger.info(`Update subtask: ${subTaskId}`);

  const subtask = await SubTask.findById(subTaskId);
  if (!subtask) {
    logger.warn(`Subtask not found: ${subTaskId}`);
    throw new ApiError(404, "Subtask not found");
  }

  if (title !== undefined) subtask.title = title;
  if (description !== undefined) subtask.description = description;
  if (status !== undefined) subtask.status = status;

  await subtask.save();

  logger.info(`Subtask updated: ${subTaskId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, subtask, "Subtask updated successfully"));
});

// ❌ Delete subtask
const deleteSubTask = asyncHandler(async (req, res) => {
  const { subTaskId } = req.params;

  logger.info(`Delete subtask: ${subTaskId}`);

  const subtask = await SubTask.findById(subTaskId);
  if (!subtask) {
    logger.warn(`Subtask not found: ${subTaskId}`);
    throw new ApiError(404, "Subtask not found");
  }

  await subtask.deleteOne();

  logger.info(`Subtask deleted: ${subTaskId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Subtask deleted successfully"));
});

export {
  createSubTask,
  createTask,
  deleteTask,
  deleteSubTask,
  getTaskById,
  getTasks,
  updateSubTask,
  updateTask,
};