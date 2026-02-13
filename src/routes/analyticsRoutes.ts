/**
 * Routes Analytics - Module Analyses Intelligentes
 * HEAVEN-SERVICES PRO
 */

import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import {
  getDashboard,
  getAnalyseCommerciale,
  getAnalyseFinanciere,
  getAnalyseClients,
  getAnalysePredictive,
  getAlertes,
  genererRapport,
  exportData,
} from '../controllers/analyticsController.js';

const router = Router();

// Toutes les routes analytics nécessitent une authentification
router.use(authenticate);

// Dashboard global KPIs
router.get('/dashboard', getDashboard);

// Analyse commerciale
router.get('/commercial', getAnalyseCommerciale);

// Analyse financière
router.get('/financier', getAnalyseFinanciere);

// Analyse clients
router.get('/clients', getAnalyseClients);

// Prévisions et analyse prédictive
router.get('/previsions', getAnalysePredictive);

// Alertes intelligentes
router.get('/alertes', getAlertes);

// Génération de rapports
router.post('/rapports/generer', genererRapport);

// Export de données
router.get('/export', exportData);

export default router;
