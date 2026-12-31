import { Router } from "express";
import * as categorySpecController from "../controllers/categorySpec.controller.js";

const router = Router();

router.get("/", categorySpecController.getAll);

export default router;
