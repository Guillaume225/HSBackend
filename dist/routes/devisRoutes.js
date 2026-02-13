"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getDevis);
router.get('/:id', index_js_1.getDevisById);
router.get('/:id/pdf', index_js_1.getDevisPDF);
router.post('/', (0, index_js_2.validateBody)(index_js_3.devisSchema), index_js_1.createDevis);
router.put('/:id', (0, index_js_2.validateBody)(index_js_3.devisSchema.partial()), index_js_1.updateDevis);
router.patch('/:id/statut', index_js_1.updateStatutDevis);
router.post('/:id/email', index_js_1.envoyerDevisEmail);
router.post('/:id/transformer', index_js_1.transformerDevis);
router.delete('/:id', index_js_1.deleteDevis);
exports.default = router;
//# sourceMappingURL=devisRoutes.js.map