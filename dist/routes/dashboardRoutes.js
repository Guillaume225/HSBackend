"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const router = (0, express_1.Router)();
router.use(index_js_2.authenticate);
router.get('/stats', index_js_1.getDashboardStats);
router.get('/financier', index_js_1.getResumeFinancier);
exports.default = router;
//# sourceMappingURL=dashboardRoutes.js.map