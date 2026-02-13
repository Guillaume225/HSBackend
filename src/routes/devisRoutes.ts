import { Router } from 'express';
import { 
  getDevis, 
  getDevisById, 
  createDevis, 
  updateDevis, 
  updateStatutDevis,
  deleteDevis,
  envoyerDevisEmail,
  transformerDevis,
  getDevisPDF,
  getDevisStats,
  getDevisHistorique
} from '../controllers/index.js';
import { authenticate, validateBody, validateQuery } from '../middlewares/index.js';
import { devisSchema, paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getDevisStats);
router.get('/', validateQuery(paginationSchema), getDevis);
router.get('/:id', getDevisById);
router.get('/:id/historique', getDevisHistorique);
router.get('/:id/pdf', getDevisPDF);
router.post('/', validateBody(devisSchema), createDevis);
router.put('/:id', validateBody(devisSchema.partial()), updateDevis);
router.patch('/:id/statut', updateStatutDevis);
router.post('/:id/email', envoyerDevisEmail);
router.post('/:id/transformer', transformerDevis);
router.delete('/:id', deleteDevis);

export default router;
