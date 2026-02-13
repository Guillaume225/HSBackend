"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getBonsLivraison);
router.get('/:id', index_js_1.getBonLivraisonById);
router.get('/:id/pdf', index_js_1.getBonLivraisonPDF);
router.post('/', index_js_1.createBonLivraison);
router.put('/:id', index_js_1.updateBonLivraison);
router.delete('/:id', index_js_1.deleteBonLivraison);
exports.default = router;
//# sourceMappingURL=bonLivraisonRoutes.js.map