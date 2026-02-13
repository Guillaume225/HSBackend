import { Router } from 'express';
import { 
  getReglements, 
  getReglementById, 
  createReglement, 
  updateReglement, 
  deleteReglement,
  getReglementsByFacture,
  getReglementStats
} from '../controllers/index.js';
import { authenticate, validateBody, validateQuery } from '../middlewares/index.js';
import { reglementSchema, paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getReglementStats);
router.get('/', validateQuery(paginationSchema), getReglements);
router.get('/facture/:factureId', getReglementsByFacture);
router.get('/:id', getReglementById);
router.post('/', validateBody(reglementSchema), createReglement);
router.put('/:id', updateReglement);
router.delete('/:id', deleteReglement);

export default router;
