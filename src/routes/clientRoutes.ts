import { Router } from 'express';
import { 
  getClients, 
  getClientById, 
  createClient, 
  updateClient, 
  deleteClient,
  getClientStats 
} from '../controllers/index.js';
import { authenticate, validateBody, validateQuery } from '../middlewares/index.js';
import { clientSchema, paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(paginationSchema), getClients);
router.get('/:id', getClientById);
router.get('/:id/stats', getClientStats);
router.post('/', validateBody(clientSchema), createClient);
router.put('/:id', validateBody(clientSchema.partial()), updateClient);
router.delete('/:id', deleteClient);

export default router;
