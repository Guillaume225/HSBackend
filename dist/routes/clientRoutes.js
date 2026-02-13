"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/', (0, index_js_2.validateQuery)(index_js_3.paginationSchema), index_js_1.getClients);
router.get('/:id', index_js_1.getClientById);
router.get('/:id/stats', index_js_1.getClientStats);
router.post('/', (0, index_js_2.validateBody)(index_js_3.clientSchema), index_js_1.createClient);
router.put('/:id', (0, index_js_2.validateBody)(index_js_3.clientSchema.partial()), index_js_1.updateClient);
router.delete('/:id', index_js_1.deleteClient);
exports.default = router;
//# sourceMappingURL=clientRoutes.js.map