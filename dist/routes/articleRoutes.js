"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getArticles);
router.get('/categories', index_js_1.getCategories);
router.get('/low-stock', index_js_1.getArticlesLowStock);
router.get('/:id', index_js_1.getArticleById);
router.post('/', (0, index_js_2.validateBody)(index_js_3.articleSchema), index_js_1.createArticle);
router.put('/:id', (0, index_js_2.validateBody)(index_js_3.articleSchema.partial()), index_js_1.updateArticle);
router.delete('/:id', index_js_1.deleteArticle);
exports.default = router;
//# sourceMappingURL=articleRoutes.js.map