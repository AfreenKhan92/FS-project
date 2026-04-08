import { Router } from "express";

import {
 getProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addMemberToProject,
  updateMemberRole,
  deleteMember
} from "../controllers/project-controllers.js";

import { validatorMiddleware } from "../middlewares/validator-middleware.js";

import {projectCreateValidator,addMemberToProjectValidator
} from "../validators/index.js";

import { verifyJWT , validateProjectPermission} from "../middlewares/auth-middleware.js";
import { AvailableUserRoles, UserRolesEnum } from "../utils/constants.js";

const router = Router();
router.use(verifyJWT);
router
.route("/")
.get(getProjects)
.post(
  projectCreateValidator(),
  validatorMiddleware,
  createProject
);

router
.route("/:projectId")
.get(validateProjectPermission(AvailableUserRoles),
 getProjectById)
.put(
    validateProjectPermission([UserRolesEnum.ADMIN]),
    projectCreateValidator(),
    validatorMiddleware,
    updateProject
  )
  .delete(
     validateProjectPermission([UserRolesEnum.ADMIN]),
    deleteProject
  )

router
.route("/:projectId/members")
.get(getProjectMembers)
.post(
  addMemberToProjectValidator([UserRolesEnum.ADMIN,UserRolesEnum.PROJECT_ADMIN,
    UserRolesEnum.MEMBER ]),
  validatorMiddleware,
  addMemberToProject
);
//here the user can update his role if he is a member of the project and the role is valid, but he cannot update his role to admin or project admin
router
.route("/:projectId/members/:userId")
.put(validateProjectPermission([UserRolesEnum.ADMIN ]),
  validatorMiddleware,
  updateMemberRole
)
.delete(
    validateProjectPermission([UserRolesEnum.ADMIN ]),
    deleteMember
);

export default router;