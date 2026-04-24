import mongoose from "mongoose";
import { User } from "../models/user-models.js";
import { Project } from "../models/project-models.js";
import { Task } from "../models/task-models.js";
import { SubTask } from "../models/subtask-models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { UserRolesEnum } from "../utils/constants.js";
import { ProjectNote } from "../models/note-models.js";
import logger from "../utils/logger.js";

// 📄 Get all notes for a project
const getNotesByProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  logger.info(`Fetching notes for project: ${projectId}`);

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    logger.warn(`Invalid projectId: ${projectId}`);
    throw new ApiError(400, "Invalid projectId");
  }

  const projectExists = await Project.findById(projectId);
  if (!projectExists) {
    logger.warn(`Project not found: ${projectId}`);
    throw new ApiError(404, "Project not found");
  }

  const notes = await ProjectNote.find({ project: projectId })
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });

  logger.info(`Notes fetched for project: ${projectId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, notes, "Notes fetched successfully"));
});

// ✍️ Create note
const createNote = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { content } = req.body;

  logger.info(`Create note request by user: ${req.user._id}`);

  if (!content) {
    logger.warn("Create note failed - content missing");
    throw new ApiError(400, "Content is required");
  }

  const projectExists = await Project.findById(projectId);
  if (!projectExists) {
    logger.warn(`Project not found: ${projectId}`);
    throw new ApiError(404, "Project not found");
  }

  const note = await ProjectNote.create({
    project: projectId,
    createdBy: req.user._id,
    content,
    attachment: req.file ? req.file.path : null,
  });

  logger.info(`Note created: ${note._id}`);

  return res
    .status(201)
    .json(new ApiResponse(201, note, "Note created successfully"));
});

// 🔍 Get note by ID
const getNoteById = asyncHandler(async (req, res) => {
  const { noteId } = req.params;

  logger.info(`Fetching note: ${noteId}`);

  if (!mongoose.Types.ObjectId.isValid(noteId)) {
    logger.warn(`Invalid noteId: ${noteId}`);
    throw new ApiError(400, "Invalid noteId");
  }

  const note = await ProjectNote.findById(noteId)
    .populate("createdBy", "name email");

  if (!note) {
    logger.warn(`Note not found: ${noteId}`);
    throw new ApiError(404, "Note not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Note fetched successfully"));
});

// ✏️ Update note
const updateNote = asyncHandler(async (req, res) => {
  const { noteId } = req.params;
  const { content } = req.body;

  logger.info(`Update note request: ${noteId}`);

  if (!mongoose.Types.ObjectId.isValid(noteId)) {
    logger.warn(`Invalid noteId: ${noteId}`);
    throw new ApiError(400, "Invalid noteId");
  }

  const note = await ProjectNote.findById(noteId);

  if (!note) {
    logger.warn(`Note not found: ${noteId}`);
    throw new ApiError(404, "Note not found");
  }

  if (note.createdBy.toString() !== req.user._id.toString()) {
    logger.warn(`Unauthorized update attempt by user: ${req.user._id}`);
    throw new ApiError(403, "Not allowed to update this note");
  }

  note.content = content || note.content;

  await note.save();

  logger.info(`Note updated: ${noteId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Note updated successfully"));
});

// 🗑️ Delete note
const deleteNote = asyncHandler(async (req, res) => {
  const { noteId } = req.params;

  logger.info(`Delete note request: ${noteId}`);

  if (!mongoose.Types.ObjectId.isValid(noteId)) {
    logger.warn(`Invalid noteId: ${noteId}`);
    throw new ApiError(400, "Invalid noteId");
  }

  const note = await ProjectNote.findById(noteId);

  if (!note) {
    logger.warn(`Note not found: ${noteId}`);
    throw new ApiError(404, "Note not found");
  }

  if (note.createdBy.toString() !== req.user._id.toString()) {
    logger.warn(`Unauthorized delete attempt by user: ${req.user._id}`);
    throw new ApiError(403, "Not allowed to delete this note");
  }

  await note.deleteOne();

  logger.info(`Note deleted: ${noteId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Note deleted successfully"));
});

export {
  getNotesByProject,
  createNote,
  getNoteById,
  updateNote,
  deleteNote,
};