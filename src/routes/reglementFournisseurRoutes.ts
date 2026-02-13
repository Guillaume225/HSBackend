import { Router } from 'express';
import { 
  getReglementsFournisseur, 
  getReglementFournisseurById, 
  createReglementFournisseur, 
  updateReglementFournisseur, 
  deleteReglementFournisseur,
  getReglementsFournisseurStats
} from '../controllers/reglementFournisseurController.js';
import { authenticate, validateQuery } from '../middlewares/index.js';
import { paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getReglementsFournisseurStats);
router.get('/', validateQuery(paginationSchema), getReglementsFournisseur);
router.get('/:id', getReglementFournisseurById);
router.post('/', createReglementFournisseur);
router.put('/:id', updateReglementFournisseur);
router.delete('/:id', deleteReglementFournisseur);

export default router;
