"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authRoutes_js_1 = __importDefault(require("./authRoutes.js"));
const clientRoutes_js_1 = __importDefault(require("./clientRoutes.js"));
const fournisseurRoutes_js_1 = __importDefault(require("./fournisseurRoutes.js"));
const articleRoutes_js_1 = __importDefault(require("./articleRoutes.js"));
const devisRoutes_js_1 = __importDefault(require("./devisRoutes.js"));
const commandeRoutes_js_1 = __importDefault(require("./commandeRoutes.js"));
const bonLivraisonRoutes_js_1 = __importDefault(require("./bonLivraisonRoutes.js"));
const factureRoutes_js_1 = __importDefault(require("./factureRoutes.js"));
const reglementRoutes_js_1 = __importDefault(require("./reglementRoutes.js"));
const dashboardRoutes_js_1 = __importDefault(require("./dashboardRoutes.js"));
const router = (0, express_1.Router)();
router.use('/auth', authRoutes_js_1.default);
router.use('/clients', clientRoutes_js_1.default);
router.use('/fournisseurs', fournisseurRoutes_js_1.default);
router.use('/articles', articleRoutes_js_1.default);
router.use('/devis', devisRoutes_js_1.default);
router.use('/commandes', commandeRoutes_js_1.default);
router.use('/bons-livraison', bonLivraisonRoutes_js_1.default);
router.use('/factures', factureRoutes_js_1.default);
router.use('/reglements', reglementRoutes_js_1.default);
router.use('/dashboard', dashboardRoutes_js_1.default);
exports.default = router;
//# sourceMappingURL=index.js.map