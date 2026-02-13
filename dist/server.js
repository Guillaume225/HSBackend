"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("express-async-errors");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const index_js_1 = require("./config/index.js");
const index_js_2 = require("./middlewares/index.js");
const index_js_3 = __importDefault(require("./routes/index.js"));
const app = (0, express_1.default)();
// Security middleware
app.use((0, helmet_1.default)());
// CORS configuration
app.use((0, cors_1.default)({
    origin: index_js_1.env.NODE_ENV === 'production'
        ? ['https://your-domain.com']
        : ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
// Body parsing
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Request logging
if (index_js_1.env.NODE_ENV !== 'test') {
    app.use((0, morgan_1.default)(index_js_1.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}
// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: index_js_1.env.NODE_ENV,
    });
});
// API info endpoint
app.get('/api', (req, res) => {
    res.json({
        name: 'HEAVEN-SERVICES PRO API',
        version: '1.0.0',
        description: 'API de gestion commerciale pour HEAVEN-SERVICES PRO',
        endpoints: {
            auth: '/api/auth',
            clients: '/api/clients',
            fournisseurs: '/api/fournisseurs',
            articles: '/api/articles',
            devis: '/api/devis',
            commandes: '/api/commandes',
            bonsLivraison: '/api/bons-livraison',
            factures: '/api/factures',
            reglements: '/api/reglements',
            dashboard: '/api/dashboard',
        },
    });
});
// API routes
app.use('/api', index_js_3.default);
// 404 handler
app.use(index_js_2.notFoundHandler);
// Error handler
app.use(index_js_2.errorHandler);
// Graceful shutdown
const shutdown = async () => {
    console.log('\n🔄 Fermeture en cours...');
    await index_js_1.prisma.$disconnect();
    console.log('✅ Connexion à la base de données fermée');
    process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
// Start server
const startServer = async () => {
    try {
        // Test database connection
        await index_js_1.prisma.$connect();
        console.log('✅ Connexion à SQL Server réussie');
        app.listen(index_js_1.env.PORT, () => {
            console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║      🚀 HEAVEN-SERVICES PRO API                               ║
║                                                               ║
║      Serveur démarré sur le port ${index_js_1.env.PORT}                         ║
║      URL: http://localhost:${index_js_1.env.PORT}                               ║
║      Environnement: ${index_js_1.env.NODE_ENV.padEnd(10)}                          ║
║                                                               ║
║      Routes disponibles:                                      ║
║      • GET  /health         - État du serveur                 ║
║      • GET  /api            - Info API                        ║
║      • POST /api/auth/login - Connexion                       ║
║      • *    /api/*          - Routes API                      ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
      `);
        });
    }
    catch (error) {
        console.error('❌ Erreur au démarrage:', error);
        process.exit(1);
    }
};
startServer();
exports.default = app;
//# sourceMappingURL=server.js.map