"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuth = exports.authorize = exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const index_js_1 = require("../config/index.js");
const authenticate = async (req, res, next) => {
    try {
        // En mode développement, permettre l'accès sans authentification
        if (index_js_1.env.NODE_ENV === 'development' && !req.headers.authorization) {
            req.user = {
                userId: 'dev-user',
                email: 'dev@heavenservices.com',
                role: 'admin'
            };
            next();
            return;
        }
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({
                success: false,
                message: 'Token d\'authentification manquant'
            });
            return;
        }
        const token = authHeader.split(' ')[1];
        try {
            const decoded = jsonwebtoken_1.default.verify(token, index_js_1.env.JWT_SECRET);
            // Vérifier que l'utilisateur existe toujours et est actif
            const user = await index_js_1.prisma.user.findUnique({
                where: { id: decoded.userId },
                select: { id: true, actif: true }
            });
            if (!user || !user.actif) {
                res.status(401).json({
                    success: false,
                    message: 'Utilisateur non trouvé ou désactivé'
                });
                return;
            }
            req.user = decoded;
            next();
        }
        catch (jwtError) {
            res.status(401).json({
                success: false,
                message: 'Token invalide ou expiré'
            });
            return;
        }
    }
    catch (error) {
        next(error);
    }
};
exports.authenticate = authenticate;
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: 'Non authentifié'
            });
            return;
        }
        if (!roles.includes(req.user.role)) {
            res.status(403).json({
                success: false,
                message: 'Accès non autorisé pour ce rôle'
            });
            return;
        }
        next();
    };
};
exports.authorize = authorize;
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            try {
                const decoded = jsonwebtoken_1.default.verify(token, index_js_1.env.JWT_SECRET);
                req.user = decoded;
            }
            catch {
                // Token invalide, on continue sans utilisateur
            }
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.optionalAuth = optionalAuth;
//# sourceMappingURL=auth.js.map