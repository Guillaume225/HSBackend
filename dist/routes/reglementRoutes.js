"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getReglements);
router.get('/facture/:factureId', index_js_1.getReglementsByFacture);
router.get('/:id', index_js_1.getReglementById);
router.post('/', (0, index_js_2.validateBody)(index_js_3.reglementSchema), index_js_1.createReglement);
router.put('/:id', index_js_1.updateReglement);
router.delete('/:id', index_js_1.deleteReglement);
exports.default = router;
//# sourceMappingURL=reglementRoutes.js.map