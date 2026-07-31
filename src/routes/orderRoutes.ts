import { Router } from "express";
import {
  listOrders,
  getOrder,
  updateOrderStatus,
  idParamsValidation,
  listQueryValidation,
  statusValidation,
  requireAdmin,
} from "../controllers/orderController";
import { authenticate } from "../middleware/auth";

const router = Router();

// Order routes require authentication and are scoped to the authenticated
// customer's own orders (admins may access any order).
router.get("/", authenticate, listQueryValidation, listOrders);
router.get("/:id", authenticate, idParamsValidation, getOrder);

// Admin-only: update order status.
router.patch(
  "/:id/status",
  ...requireAdmin,
  idParamsValidation,
  statusValidation,
  updateOrderStatus,
);

export default router;
