import express from "express";
const router = express.Router();

import { verifyJWT, validateProjectPermission } from "../middlewares/auth-middleware.js";
import {upload }from "../middlewares/multer-middleware.js";

import {
  getNotesByProject,
  createNote,
  getNoteById,
  updateNote,
  deleteNote
} from "../controllers/note-controllers.js";


router.get("/:projectId", verifyJWT, getNotesByProject);
router.post(
  "/:projectId",
  verifyJWT,
   upload.single("file"), 
  
  createNote
);
router.get("/:projectId/n/:noteId", verifyJWT, getNoteById);

router.put(
  "/:projectId/n/:noteId",
  verifyJWT,
  upload.single("file"),
  updateNote
);

router.delete(
  "/:projectId/n/:noteId",
  verifyJWT,
  upload.single("file"),
  deleteNote
);

export default router;