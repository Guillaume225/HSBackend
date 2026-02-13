"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../controllers/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const router = (0, express_1.Router)();
router.post('/login', (0, index_js_2.validateBody)(index_js_3.loginSchema), index_js_1.login);
router.post('/register', (0, index_js_2.validateBody)(index_js_3.registerSchema), index_js_1.register);
router.post('/refresh', index_js_1.refreshToken);
router.get('/me', index_js_2.authenticate, index_js_1.getMe);
router.post('/logout', index_js_2.authenticate, index_js_1.logout);
router.post('/change-password', index_js_2.authenticate, (0, index_js_2.validateBody)(index_js_3.changePasswordSchema), index_js_1.changePassword);
exports.default = router;
//# sourceMappingURL=authRoutes.js.map