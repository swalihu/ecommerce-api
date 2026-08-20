import { Router } from 'express';
import {
  registerValidation,
  register,
  loginValidation,
  login,
} from '../controllers/authController';

const router = Router();

router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);

export default router;
