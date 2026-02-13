"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = exports.errorHandler = exports.ConflictError = exports.ForbiddenError = exports.UnauthorizedError = exports.ValidationError = exports.NotFoundError = exports.AppError = void 0;
const zod_1 = require("zod");
const library_1 = require("@prisma/client/runtime/library");
const index_js_1 = require("../config/index.js");
class AppError extends Error {
    statusCode;
    isOperational;
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class NotFoundError extends AppError {
    constructor(resource = 'Ressource') {
        super(`${resource} non trouvé(e)`, 404);
    }
}
exports.NotFoundError = NotFoundError;
class ValidationError extends AppError {
    constructor(message = 'Données invalides') {
        super(message, 400);
    }
}
exports.ValidationError = ValidationError;
class UnauthorizedError extends AppError {
    constructor(message = 'Non autorisé') {
        super(message, 401);
    }
}
exports.UnauthorizedError = UnauthorizedError;
class ForbiddenError extends AppError {
    constructor(message = 'Accès interdit') {
        super(message, 403);
    }
}
exports.ForbiddenError = ForbiddenError;
class ConflictError extends AppError {
    constructor(message = 'Conflit de données') {
        super(message, 409);
    }
}
exports.ConflictError = ConflictError;
const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);
    let statusCode = 500;
    let message = 'Erreur interne du serveur';
    let errors;
    // Erreur personnalisée AppError
    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
    }
    // Erreur de validation Zod
    if (err instanceof zod_1.ZodError) {
        statusCode = 400;
        message = 'Erreur de validation';
        errors = err.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message
        }));
    }
    // Erreurs Prisma
    if (err instanceof library_1.PrismaClientKnownRequestError) {
        switch (err.code) {
            case 'P2002':
                statusCode = 409;
                const target = err.meta?.target?.join(', ') || 'champ';
                message = `Une entrée avec ce(s) ${target} existe déjà`;
                break;
            case 'P2025':
                statusCode = 404;
                message = 'Enregistrement non trouvé';
                break;
            case 'P2003':
                statusCode = 400;
                message = 'Violation de contrainte de clé étrangère';
                break;
            default:
                message = 'Erreur de base de données';
        }
    }
    if (err instanceof library_1.PrismaClientValidationError) {
        statusCode = 400;
        message = 'Données invalides pour la base de données';
    }
    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Token invalide';
    }
    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Token expiré';
    }
    const response = {
        success: false,
        message,
        ...(errors && { errors }),
        ...(index_js_1.env.NODE_ENV === 'development' && { stack: err.stack })
    };
    res.status(statusCode).json(response);
};
exports.errorHandler = errorHandler;
const notFoundHandler = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} non trouvée`
    });
};
exports.notFoundHandler = notFoundHandler;
//# sourceMappingURL=errorHandler.js.map