import { Router } from 'express';
import { 
  getArticles, 
  getArticleById, 
  createArticle, 
  updateArticle, 
  deleteArticle,
  getCategories,
  getArticlesLowStock
} from '../controllers/index.js';
import { authenticate, validateBody, validateQuery } from '../middlewares/index.js';
import { articleSchema, paginationSchema } from '../utils/index.js';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(paginationSchema), getArticles);
router.get('/categories', getCategories);
router.get('/low-stock', getArticlesLowStock);
router.get('/:id', getArticleById);
router.post('/', validateBody(articleSchema), createArticle);
router.put('/:id', validateBody(articleSchema.partial()), updateArticle);
router.delete('/:id', deleteArticle);

export default router;
