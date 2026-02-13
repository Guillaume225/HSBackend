import { Router } from 'express';
import {
  getParametres,
  getParametre,
  upsertParametre,
  deleteParametre,
  getInformationsSociete,
  updateInformationsSociete,
  getConfigurationEmail,
  updateConfigurationEmail,
  getNumerotationDocuments,
  updateNumerotationDocuments,
  getConfigurationTVA,
  updateConfigurationTVA,
  getModelesDocuments,
  updateModelesDocuments,
  testConnexionEmail,
  getPublicParametres,
} from '../controllers/parametresController.js';
import { optionalAuth } from '../middlewares/index.js';

const router = Router();

// Route publique sans authentification (pour la page de login)
router.get('/public', getPublicParametres);

// Auth optionnel pour toutes les autres routes (permet l'accès en dev)
router.use(optionalAuth);

// Routes génériques
router.get('/', getParametres);
router.get('/cle/:cle', getParametre);
router.put('/cle/:cle', upsertParametre);
router.delete('/cle/:cle', deleteParametre);

// Routes spécifiques par section
router.get('/societe', getInformationsSociete);
router.put('/societe', updateInformationsSociete);

router.get('/email', getConfigurationEmail);
router.put('/email', updateConfigurationEmail);
router.post('/email/test', testConnexionEmail);

router.get('/numerotation', getNumerotationDocuments);
router.put('/numerotation', updateNumerotationDocuments);

router.get('/tva', getConfigurationTVA);
router.put('/tva', updateConfigurationTVA);

router.get('/modeles', getModelesDocuments);
router.put('/modeles', updateModelesDocuments);

export default router;
