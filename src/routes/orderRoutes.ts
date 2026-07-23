import { Router } from "express";
import {
  listOrders,
  getOrder,
  idParamsValidation,
  listQueryValidation,
} from "../controllers/orderController";
import { authenticate } from "../middleware/auth";

const router = Router();

// Order routes require authentication and are scoped to the authenticated
// customer's own orders (admins may access any order).
router.get("/", authenticate, listQueryValidation, listOrders);
router.get("/:id", authenticate, idParamsValidation, getOrder);

export default router;
