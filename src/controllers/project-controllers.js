import { User } from "../models/user-models.js";
import { Project } from "../models/project-models.js";
import { ProjectMember } from "../models/projectmember-models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { UserRolesEnum } from "../utils/constants.js";
import logger from "../utils/logger.js";

// 📄 Get all projects
const getProjects = asyncHandler(async (req, res) => {
  logger.info(`Fetching projects for user: ${req.user._id}`);

  const projects = await ProjectMember.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(req.user._id),
      },
    },
    {
      $lookup: {
        from: "projects",
        localField: "project",
        foreignField: "_id",
        as: "projects",
      },
    },
  ]);

  logger.info(`Projects fetched for user: ${req.user._id}`);

  return res
    .status(200)
    .json(new ApiResponse(200, projects, "Projects fetched successfully"));
});

// 🆕 Create project
const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  logger.info(`Create project request by user: ${req.user._id}`);

  if (!name) {
    logger.warn("Project creation failed - name missing");
    throw new ApiError(400, "Project name is required");
  }

  const project = await Project.create({
    name,
    description,
    createdBy: new mongoose.Types.ObjectId(req.user._id),
  });

  await ProjectMember.create({
    project: project._id,
    user: req.user._id,
    role: UserRolesEnum.ADMIN,
  });

  logger.info(`Project created: ${project._id}`);

  return res
    .status(201)
    .json(new ApiResponse(201, project, "Project created successfully"));
});

// 🔍 Get project by ID
const getProjectById = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  logger.info(`Fetching project: ${projectId}`);

  const project = await Project.findById(projectId);

  if (!project) {
    logger.warn(`Project not found: ${projectId}`);
    throw new ApiError(404, "Project not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project fetched successfully"));
});

// ✏️ Update project
const updateProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const { projectId } = req.params;

  logger.info(`Update project request: ${projectId}`);

  const project = await Project.findByIdAndUpdate(
    projectId,
    { name, description },
    { new: true }
  );

  if (!project) {
    logger.warn(`Project not found: ${projectId}`);
    throw new ApiError(404, "Project not found");
  }

  logger.info(`Project updated: ${projectId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project updated successfully"));
});

// 🗑️ Delete project
const deleteProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  logger.info(`Delete project request: ${projectId}`);

  const project = await Project.findByIdAndDelete(projectId);

  if (!project) {
    logger.warn(`Project not found: ${projectId}`);
    throw new ApiError(404, "Project not found");
  }

  logger.info(`Project deleted: ${projectId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Project deleted successfully"));
});

// 👥 Get members
const getProjectMembers = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  logger.info(`Fetching members for project: ${projectId}`);

  if (!projectId) {
    throw new ApiError(400, "Project ID is required");
  }

  const members = await ProjectMember.find({
    project: new mongoose.Types.ObjectId(projectId),
  }).populate("user", "email name");

  if (!members || members.length === 0) {
    logger.info(`No members found for project: ${projectId}`);
    return res
      .status(200)
      .json(new ApiResponse(200, [], "No members found"));
  }

  return res
    .status(200)
    .json(new ApiResponse(200, members, "Members fetched successfully"));
});

// ➕ Add member
const addMemberToProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { email, role } = req.body;

  logger.info(`Add member request for project: ${projectId}`);

  if (!email || !role) {
    logger.warn("Missing email or role");
    throw new ApiError(400, "Email and role required");
  }

  if (!Object.values(UserRolesEnum).includes(role)) {
    logger.warn(`Invalid role: ${role}`);
    throw new ApiError(400, "Invalid role");
  }

  const user = await User.findOne({ email });

  if (!user) {
    logger.warn(`User not found: ${email}`);
    throw new ApiError(404, "User not found");
  }

  const member = await ProjectMember.findOneAndUpdate(
    {
      project: projectId,
      user: user._id,
    },
    {
      project: projectId,
      user: user._id,
      role,
    },
    { new: true, upsert: true }
  );

  logger.info(`Member added/updated: ${user._id} in project ${projectId}`);

  return res
    .status(201)
    .json(new ApiResponse(201, member, "Member added successfully"));
});

// 🔄 Update role
const updateMemberRole = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;
  const { newRole } = req.body;

  logger.info(`Update role request for user ${userId} in project ${projectId}`);

  if (!Object.values(UserRolesEnum).includes(newRole)) {
    logger.warn(`Invalid role: ${newRole}`);
    throw new ApiError(400, "Invalid role");
  }

  const projectMember = await ProjectMember.findOne({
    project: projectId,
    user: userId,
  });

  if (!projectMember) {
    logger.warn("Member not found");
    throw new ApiError(404, "Member not found");
  }

  projectMember.role = newRole;
  await projectMember.save();

  logger.info(`Role updated for user ${userId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, projectMember, "Role updated"));
});

// ❌ Delete member
const deleteMember = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;

  logger.info(`Delete member request: ${userId} from project ${projectId}`);

  const projectMember = await ProjectMember.findOne({
    project: projectId,
    user: userId,
  });

  if (!projectMember) {
    logger.warn("Member not found");
    throw new ApiError(404, "Member not found");
  }

  await projectMember.deleteOne();

  logger.info(`Member removed: ${userId}`);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Member deleted successfully"));
});

export {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addMemberToProject,
  updateMemberRole,
  deleteMember,
};