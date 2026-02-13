import { Router } from 'express';
import { 
  getFactures, 
  getFactureById, 
  createFacture, 
  updateFacture, 
  deleteFacture,
  getFacturePDF,
  envoyerFactureEmail,
  getFacturesImpayees,
  getFactureStats
} from '../controllers/index.js';
import { authenticate, validateBody, validateQuery } from '../middlewares/index.js';
import { factureSchema, paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(paginationSchema), getFactures);
router.get('/stats', getFactureStats);
router.get('/impayees', getFacturesImpayees);
router.get('/:id', getFactureById);
router.get('/:id/pdf', getFacturePDF);
router.post('/', validateBody(factureSchema), createFacture);
router.put('/:id', validateBody(factureSchema.partial()), updateFacture);
router.post('/:id/email', envoyerFactureEmail);
router.delete('/:id', deleteFacture);

export default router;
