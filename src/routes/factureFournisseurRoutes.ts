import { Router } from 'express';
import { 
  getFacturesFournisseur, 
  getFactureFournisseurById, 
  createFactureFournisseur, 
  updateFactureFournisseur, 
  deleteFactureFournisseur,
  getFacturesFournisseurStats
} from '../controllers/factureFournisseurController.js';
import { authenticate, validateQuery } from '../middlewares/index.js';
import { paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getFacturesFournisseurStats);
router.get('/', validateQuery(paginationSchema), getFacturesFournisseur);
router.get('/:id', getFactureFournisseurById);
router.post('/', createFactureFournisseur);
router.put('/:id', updateFactureFournisseur);
router.delete('/:id', deleteFactureFournisseur);

export default router;
