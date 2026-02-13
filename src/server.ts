import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, prisma } from './config/index.js';
import { errorHandler, notFoundHandler } from './middlewares/index.js';
import routes from './routes/index.js';

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: env.NODE_ENV === 'production' 
    ? ['https://your-domain.com'] 
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: env.NODE_ENV,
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
app.use('/api', routes);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Graceful shutdown
const shutdown = async (): Promise<void> => {
  console.log('\n🔄 Fermeture en cours...');
  await prisma.$disconnect();
  console.log('✅ Connexion à la base de données fermée');
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Start server
const startServer = async (): Promise<void> => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Connexion à SQL Server réussie');

    app.listen(env.PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║      🚀 HEAVEN-SERVICES PRO API                               ║
║                                                               ║
║      Serveur démarré sur le port ${env.PORT}                         ║
║      URL: http://localhost:${env.PORT}                               ║
║      Environnement: ${env.NODE_ENV.padEnd(10)}                          ║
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
  } catch (error) {
    console.error('❌ Erreur au démarrage:', error);
    process.exit(1);
  }
};

startServer();

export default app;
