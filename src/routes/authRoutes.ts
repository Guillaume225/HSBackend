import { Router } from 'express';
import { login, register, refreshToken, getMe, logout, changePassword } from '../controllers/index.js';
import { authenticate, validateBody } from '../middlewares/index.js';
import { loginSchema, registerSchema, changePasswordSchema } from '../utils/index.js';

const router = Router();

router.post('/login', validateBody(loginSchema), login);
router.post('/register', validateBody(registerSchema), register);
router.post('/refresh', refreshToken);
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);
router.post('/change-password', authenticate, validateBody(changePasswordSchema), changePassword);

export default router;
