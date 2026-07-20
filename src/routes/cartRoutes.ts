import { Router } from "express";
import {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  itemValidation,
  quantityValidation,
  paramsValidation,
} from "../controllers/cartController";
import { authenticate } from "../middleware/auth";

const router = Router();

// All cart routes require authentication and are scoped to the authenticated user.
router.get("/", authenticate, getCart);
router.post("/items", authenticate, itemValidation, addCartItem);
router.put(
  "/items/:productId",
  authenticate,
  paramsValidation,
  quantityValidation,
  updateCartItem,
);
router.delete(
  "/items/:productId",
  authenticate,
  paramsValidation,
  removeCartItem,
);

export default router;
