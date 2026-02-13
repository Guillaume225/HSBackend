import { Router } from 'express';
import {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
} from '../controllers/userController.js';
import { optionalAuth } from '../middlewares/index.js';

const router = Router();

// Auth optionnel pour toutes les routes (permet l'accès en dev)
router.use(optionalAuth);

// Routes CRUD utilisateurs
router.get('/', getUsers);
router.get('/:id', getUser);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);
router.patch('/:id/toggle-status', toggleUserStatus);

export default router;
