"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getFournisseurs);
router.get('/:id', index_js_1.getFournisseurById);
router.post('/', (0, index_js_2.validateBody)(index_js_3.fournisseurSchema), index_js_1.createFournisseur);
router.put('/:id', (0, index_js_2.validateBody)(index_js_3.fournisseurSchema.partial()), index_js_1.updateFournisseur);
router.delete('/:id', index_js_1.deleteFournisseur);
exports.default = router;
//# sourceMappingURL=fournisseurRoutes.js.map