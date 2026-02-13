"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getFactures);
router.get('/impayees', index_js_1.getFacturesImpayees);
router.get('/:id', index_js_1.getFactureById);
router.get('/:id/pdf', index_js_1.getFacturePDF);
router.post('/', (0, index_js_2.validateBody)(index_js_3.factureSchema), index_js_1.createFacture);
router.put('/:id', (0, index_js_2.validateBody)(index_js_3.factureSchema.partial()), index_js_1.updateFacture);
router.post('/:id/email', index_js_1.envoyerFactureEmail);
router.delete('/:id', index_js_1.deleteFacture);
exports.default = router;
//# sourceMappingURL=factureRoutes.js.map