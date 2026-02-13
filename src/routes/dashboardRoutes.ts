import { Router } from 'express';
import { getDashboardStats, getResumeFinancier, getCreancesClients, getCreancesStats, getDettesFournisseurs, getDettesStats } from '../controllers/index.js';
import { authenticate } from '../middlewares/index.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getDashboardStats);
router.get('/financier', getResumeFinancier);
router.get('/creances-clients', getCreancesClients);
router.get('/creances-stats', getCreancesStats);
router.get('/dettes-fournisseurs', getDettesFournisseurs);
router.get('/dettes-stats', getDettesStats);

export default router;
