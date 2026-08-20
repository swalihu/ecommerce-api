import { Router } from 'express';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  listValidation,
  idParamsValidation,
  createValidation,
  updateValidation,
  requireAdmin,
} from '../controllers/productController';

const router = Router();

// Public read access
router.get('/', listValidation, listProducts);
router.get('/:id', idParamsValidation, getProduct);

// Admin-only writes
router.post('/', ...requireAdmin, createValidation, createProduct);
router.put('/:id', ...requireAdmin, idParamsValidation, updateValidation, updateProduct);
router.delete('/:id', ...requireAdmin, idParamsValidation, deleteProduct);

export default router;
