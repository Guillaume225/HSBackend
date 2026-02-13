import { Router } from 'express';
import { 
  getBonsLivraison, 
  getBonLivraisonById, 
  createBonLivraison, 
  updateBonLivraison, 
  deleteBonLivraison,
  getBonLivraisonPDF,
  getBonLivraisonStats
} from '../controllers/index.js';
import { authenticate, validateQuery } from '../middlewares/index.js';
import { paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getBonLivraisonStats);
router.get('/', validateQuery(paginationSchema), getBonsLivraison);
router.get('/:id', getBonLivraisonById);
router.get('/:id/pdf', getBonLivraisonPDF);
router.post('/', createBonLivraison);
router.put('/:id', updateBonLivraison);
router.delete('/:id', deleteBonLivraison);

export default router;
