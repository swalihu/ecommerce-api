import { Router } from "express";
import { registerValidation, register } from "../controllers/authController";

const router = Router();

router.post("/register", registerValidation, register);

export default router;
