"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.changePassword = exports.logout = exports.getMe = exports.refreshToken = exports.register = exports.login = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const generateTokens = (user) => {
    const payload = {
        userId: user.id,
        email: user.email,
        role: user.role,
    };
    const accessOptions = {
        expiresIn: index_js_1.env.JWT_EXPIRES_IN,
    };
    const refreshOptions = {
        expiresIn: index_js_1.env.JWT_REFRESH_EXPIRES_IN,
    };
    const accessToken = jsonwebtoken_1.default.sign(payload, index_js_1.env.JWT_SECRET, accessOptions);
    const refreshToken = jsonwebtoken_1.default.sign(payload, index_js_1.env.JWT_REFRESH_SECRET, refreshOptions);
    return { accessToken, refreshToken };
};
const login = async (req, res) => {
    const { email, password } = req.body;
    const user = await index_js_1.prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            password: true,
            nom: true,
            role: true,
            actif: true,
        },
    });
    if (!user) {
        throw new index_js_2.UnauthorizedError('Email ou mot de passe incorrect');
    }
    if (!user.actif) {
        throw new index_js_2.UnauthorizedError('Compte désactivé. Contactez l\'administrateur.');
    }
    const isPasswordValid = await bcryptjs_1.default.compare(password, user.password);
    if (!isPasswordValid) {
        throw new index_js_2.UnauthorizedError('Email ou mot de passe incorrect');
    }
    const { accessToken, refreshToken } = generateTokens(user);
    // Sauvegarder le refresh token
    await index_js_1.prisma.user.update({
        where: { id: user.id },
        data: { refreshToken },
    });
    res.json({
        success: true,
        data: {
            user: {
                id: user.id,
                email: user.email,
                nom: user.nom,
                role: user.role,
            },
            accessToken,
            refreshToken,
        },
    });
};
exports.login = login;
const register = async (req, res) => {
    const { email, password, nom, role } = req.body;
    // Vérifier si l'email existe déjà
    const existingUser = await index_js_1.prisma.user.findUnique({
        where: { email },
    });
    if (existingUser) {
        throw new index_js_2.AppError('Un utilisateur avec cet email existe déjà', 409);
    }
    // Hasher le mot de passe
    const hashedPassword = await bcryptjs_1.default.hash(password, 12);
    const user = await index_js_1.prisma.user.create({
        data: {
            email,
            password: hashedPassword,
            nom,
            role: role || 'COMMERCIAL',
        },
        select: {
            id: true,
            email: true,
            nom: true,
            role: true,
            createdAt: true,
        },
    });
    const { accessToken, refreshToken } = generateTokens(user);
    await index_js_1.prisma.user.update({
        where: { id: user.id },
        data: { refreshToken },
    });
    res.status(201).json({
        success: true,
        data: {
            user,
            accessToken,
            refreshToken,
        },
    });
};
exports.register = register;
const refreshToken = async (req, res) => {
    const { refreshToken: token } = req.body;
    if (!token) {
        throw new index_js_2.UnauthorizedError('Refresh token requis');
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, index_js_1.env.JWT_REFRESH_SECRET);
        const user = await index_js_1.prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                role: true,
                actif: true,
                refreshToken: true,
            },
        });
        if (!user || !user.actif || user.refreshToken !== token) {
            throw new index_js_2.UnauthorizedError('Refresh token invalide');
        }
        const tokens = generateTokens(user);
        await index_js_1.prisma.user.update({
            where: { id: user.id },
            data: { refreshToken: tokens.refreshToken },
        });
        res.json({
            success: true,
            data: tokens,
        });
    }
    catch (error) {
        throw new index_js_2.UnauthorizedError('Refresh token invalide ou expiré');
    }
};
exports.refreshToken = refreshToken;
const getMe = async (req, res) => {
    const userId = req.user?.userId;
    const user = await index_js_1.prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            nom: true,
            role: true,
            createdAt: true,
        },
    });
    if (!user) {
        throw new index_js_2.UnauthorizedError('Utilisateur non trouvé');
    }
    res.json({
        success: true,
        data: user,
    });
};
exports.getMe = getMe;
const logout = async (req, res) => {
    const userId = req.user?.userId;
    await index_js_1.prisma.user.update({
        where: { id: userId },
        data: { refreshToken: null },
    });
    res.json({
        success: true,
        message: 'Déconnexion réussie',
    });
};
exports.logout = logout;
const changePassword = async (req, res) => {
    const userId = req.user?.userId;
    const { currentPassword, newPassword } = req.body;
    const user = await index_js_1.prisma.user.findUnique({
        where: { id: userId },
        select: { password: true },
    });
    if (!user) {
        throw new index_js_2.UnauthorizedError('Utilisateur non trouvé');
    }
    const isPasswordValid = await bcryptjs_1.default.compare(currentPassword, user.password);
    if (!isPasswordValid) {
        throw new index_js_2.UnauthorizedError('Mot de passe actuel incorrect');
    }
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, 12);
    await index_js_1.prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
    });
    res.json({
        success: true,
        message: 'Mot de passe modifié avec succès',
    });
};
exports.changePassword = changePassword;
//# sourceMappingURL=authController.js.map