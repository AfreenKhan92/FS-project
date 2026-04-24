import express from "express";
const router = express.Router();

import { verifyJWT, validateProjectPermission } from "../middlewares/auth-middleware.js";
import {upload }from "../middlewares/multer-middleware.js";

import {
  createTask,
  createSubTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  updateSubTask,
  deleteSubTask
} from "../controllers/task-controllers.js";

const isAdmin = (req, res, next) => next();

// GET all tasks
router.get("/:projectId", verifyJWT, getTasks);

// ✅ CREATE TASK with file upload
router.post(
  "/:projectId",
  verifyJWT,
  isAdmin,
  upload.array("files"),   // 👈 Multer here
  createTask
);

// GET single task
router.get("/:projectId/t/:taskId", verifyJWT, getTaskById);

// UPDATE task (optional file update)
router.put(
  "/:projectId/t/:taskId",
  verifyJWT,
  isAdmin,
  upload.array("files"),
  updateTask
);

// DELETE task
router.delete("/:projectId/t/:taskId", verifyJWT, isAdmin, deleteTask);

// ✅ CREATE subtask with file
router.post(
  "/:projectId/t/:taskId/subtasks",
  verifyJWT,
  isAdmin,
  upload.array("files"),
  createSubTask
);

// UPDATE subtask
router.put(
  "/:projectId/st/:subTaskId",
  verifyJWT,
  validateProjectPermission(["admin", "project_admin"]),
  upload.array("files"),
  updateSubTask
);

// DELETE subtask
router.delete(
  "/:projectId/st/:subTaskId",
  verifyJWT,
  validateProjectPermission(["admin", "project_admin"]),
  deleteSubTask
);
export default router;