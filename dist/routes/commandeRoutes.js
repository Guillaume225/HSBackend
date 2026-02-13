"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getCommandes);
router.get('/:id', index_js_1.getCommandeById);
router.post('/', (0, index_js_2.validateBody)(index_js_3.commandeSchema), index_js_1.createCommande);
router.put('/:id', (0, index_js_2.validateBody)(index_js_3.commandeSchema.partial()), index_js_1.updateCommande);
router.patch('/:id/statut', index_js_1.updateStatutCommande);
router.delete('/:id', index_js_1.deleteCommande);
exports.default = router;
//# sourceMappingURL=commandeRoutes.js.map