import { Router } from "express";
import {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
  idParamsValidation,
  createValidation,
  updateValidation,
  requireAdmin,
} from "../controllers/categoryController";

const router = Router();

// Public read access
router.get("/", listCategories);
router.get("/:id", idParamsValidation, getCategory);

// Admin-only writes
router.post("/", ...requireAdmin, createValidation, createCategory);
router.put(
  "/:id",
  ...requireAdmin,
  idParamsValidation,
  updateValidation,
  updateCategory,
);
router.delete("/:id", ...requireAdmin, idParamsValidation, deleteCategory);

export default router;
