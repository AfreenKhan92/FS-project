import { User } from "../models/user-models.js";
import { Project } from "../models/project-models.js";
import { ProjectMember } from "../models/projectmember-models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { mongoose } from "mongoose";
import { UserRolesEnum } from "../utils/constants.js";

// Get all projects
const getProjects = asyncHandler(async (req, res) => {
  const projects = await ProjectMember.aggregate([
    { $match: { 
      user: new mongoose.Types.ObjectId(req.user._id)
    } 
  },
    {
      $lookup: {
        from: "projects",
        localField: "project",
        foreignField: "_id",
        as: "projects",
        pipeline: [
          {
            $lookup: { 
              from: "projectmembers",
              localField: "_id",
              foreignField: "projects",
              as: "projectmembers"
            }
          },
          {
            $addFields: {
              members: {
                $size: "$projectmembers"
              }
            }
          },
          {$unwind: "$projects"},
          {$project: {
            project:{
              _id: 1,
              name: 1,
              description: 1,
              members: 1,
              createdBy: 1,
              createdAt: 1,

            },
            role: 1,
            _id: 0
          }}
        ]
      }
    },
  ]);
  return res
  .status(200)
  .json(new ApiResponse(200, projects, "Projects fetched successfully"));
});

// Create a new project
const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const project = await Project.create({ 
    name,
    description, 
    createdBy: new mongoose.Types.ObjectId(req.user._id),
  });
    await ProjectMember.create({ 
      project: new mongoose.Types.ObjectId(project._id), 
      user: new mongoose.Types.ObjectId(req.user._id), 
      role: UserRolesEnum.ADMIN 
    });



  return res
  .status(201)
  .json(new ApiResponse(201, project, "Project created successfully"));

});

// Get project by ID
const getProjectById = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const project = await Project.findById(projectId);

  if (!project) throw new ApiError(404, "Project not found");

  return res
  .status(200)
  .json(new ApiResponse(200, project, "Project fetched successfully"));
});

// Update project
const updateProject = asyncHandler(async (req, res) => {
  
  const { name, description } = req.body;
  const { projectId } = req.params;

  const project = await Project.findByIdAndUpdate(projectId, 
    { name, description }, 
    { new: true });
  if (!project) throw new ApiError(404, "Project not found");

  return res
  .status(200)
  .json(new ApiResponse(200, project, "Project updated successfully"));
});

// Delete project
const deleteProject = asyncHandler(async (req, res) => {
  const {projectId } = req.params;
  const project = await Project.findByIdAndDelete(projectId);

  if (!project) throw new ApiError(404, "Project not found");

  return res
  .status(200)
  .json(new ApiResponse(200, null, "Project deleted successfully"));
});

// Get project members
const getProjectMembers = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!projectId) {
    throw new ApiError(400, "Project ID is required");
  }

  const members = await ProjectMember.find({
    project: new mongoose.Types.ObjectId(projectId),
  }).populate("user", "email name"); 

    if (!members || members.length === 0) {
    return res
      .status(200)
      .json(new ApiResponse(200, [], "No members found"));
  }

   return res
    .status(200)
    .json(new ApiResponse(200, members, "Members fetched successfully"));
});

// Add member to project
const addMemberToProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { email, role } = req.body;

  if (!email || !role) {
    throw new ApiError(400, "Email and role are required");
  }

  if (!Object.values(UserRolesEnum).includes(role)) {
    throw new ApiError(400, "Invalid role");
  }

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, "User not found");

  const member = await ProjectMember.findOneAndUpdate(
    {
      project: new mongoose.Types.ObjectId(projectId),
      user: new mongoose.Types.ObjectId(user._id),
    },
    {
      project: new mongoose.Types.ObjectId(projectId),
      user: new mongoose.Types.ObjectId(user._id),
      role: role,
    },
    {
      new: true,
      upsert: true,
    }
  );

  return res
    .status(201)
    .json(new ApiResponse(201, member, "Member added successfully"));
});

// Update member role
const updateMemberRole = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;
  const { newRole } = req.body;

  // if (!AvailableUserRoles.includes(newRole)) 
  //   throw new ApiError(400, "Invalid role");  


if (!Object.values(UserRolesEnum).includes(newRole)) {
  throw new ApiError(400, "Invalid role");
}

  let projectMember = await ProjectMember.findOne(
    { project: new mongoose.Types.ObjectId(projectId),
      user: new mongoose.Types.ObjectId(userId) }
  
  );

  if (!projectMember) 
    throw new ApiError(404, "Member not found");

  const projectMem = await ProjectMember.findByIdAndUpdate(
    projectMember._id,
    { role :newRole},
    { new: true }
  );
    if (!projectMember) 
    throw new ApiError(404, "Member not found");

  return res
  .status(200)
  .json(new ApiResponse(200, projectMem, "Member role updated successfully"));
});

// Delete member
const deleteMember = asyncHandler(async (req, res) => {
 const { projectId, userId } = req.params;

  let projectMember = await ProjectMember.findOne(
    { project: new mongoose.Types.ObjectId(projectId),
      user: new mongoose.Types.ObjectId(userId) }
 
  );

  if (!projectMember) 
    throw new ApiError(404, "Member not found");

  const projectMem = await ProjectMember.findByIdAndDelete(
    projectMember._id,
    
  );
    if (!projectMember) 
    throw new ApiError(404, "Member not found");

  return res
  .status(200)
  .json(new ApiResponse(200, projectMem, "Member deleted successfully"));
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
  deleteMember
};
