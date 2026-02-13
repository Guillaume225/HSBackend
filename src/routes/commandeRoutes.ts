import { Router } from 'express';
import { 
  getCommandes, 
  getCommandeById, 
  createCommande, 
  updateCommande, 
  updateStatutCommande,
  deleteCommande,
  getCommandeStats
} from '../controllers/index.js';
import { authenticate, validateBody, validateQuery } from '../middlewares/index.js';
import { commandeSchema, paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getCommandeStats);
router.get('/', validateQuery(paginationSchema), getCommandes);
router.get('/:id', getCommandeById);
router.post('/', validateBody(commandeSchema), createCommande);
router.put('/:id', validateBody(commandeSchema.partial()), updateCommande);
router.patch('/:id/statut', updateStatutCommande);
router.delete('/:id', deleteCommande);

export default router;
