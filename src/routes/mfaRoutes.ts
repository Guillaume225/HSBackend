import { Router } from 'express';
import {
  generateMfaSecret,
  enableMfa,
  disableMfa,
  verifyMfaCode,
  getMfaStatus,
  regenerateBackupCodes,
} from '../controllers/mfaController.js';
import { authenticate, optionalAuth } from '../middlewares/index.js';

const router = Router();

// Route publique pour vérifier le code MFA lors de la connexion
router.post('/verify', verifyMfaCode);

// Routes protégées (nécessitent une authentification)
router.use(optionalAuth);

// Obtenir le statut MFA
router.get('/status', getMfaStatus);

// Générer un secret MFA (première étape de l'activation)
router.post('/generate', generateMfaSecret);

// Activer le MFA (après vérification du premier code)
router.post('/enable', enableMfa);

// Désactiver le MFA
router.post('/disable', disableMfa);

// Régénérer les codes de secours
router.post('/backup-codes', regenerateBackupCodes);

export default router;
