import { Router } from 'express';
import { 
  getFournisseurs, 
  getFournisseurById, 
  createFournisseur, 
  updateFournisseur, 
  deleteFournisseur 
} from '../controllers/index.js';
import { authenticate, validateBody, validateQuery } from '../middlewares/index.js';
import { fournisseurSchema, paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(paginationSchema), getFournisseurs);
router.get('/:id', getFournisseurById);
router.post('/', validateBody(fournisseurSchema), createFournisseur);
router.put('/:id', validateBody(fournisseurSchema.partial()), updateFournisseur);
router.delete('/:id', deleteFournisseur);

export default router;
