import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  getUserPermissions,
  getMyPermissions,
  updateUserPermissions,
  resetUserPermissions,
  getModulesList,
} from '../controllers/permissionController.js';

const router = Router();

// Routes protégées (authentification requise)
router.use(authenticate);

// Récupérer mes permissions
router.get('/me', getMyPermissions);

// Récupérer la liste des modules
router.get('/modules', getModulesList);

// Récupérer les permissions d'un utilisateur spécifique
router.get('/:userId', getUserPermissions);

// Mettre à jour les permissions d'un utilisateur
router.put('/:userId', updateUserPermissions);

// Réinitialiser les permissions d'un utilisateur
router.post('/:userId/reset', resetUserPermissions);

export default router;
