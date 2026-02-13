"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getArticlesLowStock = exports.getCategories = exports.deleteArticle = exports.updateArticle = exports.createArticle = exports.getArticleById = exports.getArticles = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const getArticles = async (req, res) => {
    const { page, limit, search, sortBy, sortOrder } = req.query;
    const categorie = req.query.categorie;
    const skip = (page - 1) * limit;
    const where = {};
    if (search) {
        where.OR = [
            { designation: { contains: search } },
            { description: { contains: search } },
            { code: { contains: search } },
        ];
    }
    if (categorie) {
        where.categorie = categorie;
    }
    const [articles, total] = await Promise.all([
        index_js_1.prisma.article.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'createdAt']: sortOrder || 'desc' },
        }),
        index_js_1.prisma.article.count({ where }),
    ]);
    res.json({
        success: true,
        data: articles,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getArticles = getArticles;
const getArticleById = async (req, res) => {
    const { id } = req.params;
    const article = await index_js_1.prisma.article.findUnique({
        where: { id },
    });
    if (!article) {
        throw new index_js_2.NotFoundError('Article');
    }
    res.json({
        success: true,
        data: article,
    });
};
exports.getArticleById = getArticleById;
const createArticle = async (req, res) => {
    const data = req.body;
    const code = await (0, index_js_3.generateArticleCode)();
    const article = await index_js_1.prisma.article.create({
        data: {
            ...data,
            code,
        },
    });
    res.status(201).json({
        success: true,
        data: article,
        message: 'Article créé avec succès',
    });
};
exports.createArticle = createArticle;
const updateArticle = async (req, res) => {
    const { id } = req.params;
    const data = req.body;
    const existing = await index_js_1.prisma.article.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Article');
    }
    const article = await index_js_1.prisma.article.update({
        where: { id },
        data,
    });
    res.json({
        success: true,
        data: article,
        message: 'Article mis à jour avec succès',
    });
};
exports.updateArticle = updateArticle;
const deleteArticle = async (req, res) => {
    const { id } = req.params;
    const existing = await index_js_1.prisma.article.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Article');
    }
    // Vérifier si l'article est utilisé
    const isUsed = await index_js_1.prisma.ligneFacture.findFirst({ where: { articleId: id } });
    if (isUsed) {
        await index_js_1.prisma.article.update({
            where: { id },
            data: { actif: false },
        });
        res.json({
            success: true,
            message: 'Article désactivé (utilisé dans des documents)',
        });
        return;
    }
    await index_js_1.prisma.article.delete({ where: { id } });
    res.json({
        success: true,
        message: 'Article supprimé avec succès',
    });
};
exports.deleteArticle = deleteArticle;
const getCategories = async (req, res) => {
    const categories = await index_js_1.prisma.article.findMany({
        where: { categorie: { not: null } },
        distinct: ['categorie'],
        select: { categorie: true },
    });
    res.json({
        success: true,
        data: categories.map((c) => c.categorie).filter(Boolean),
    });
};
exports.getCategories = getCategories;
const getArticlesLowStock = async (req, res) => {
    const articles = await index_js_1.prisma.article.findMany({
        where: {
            stockActuel: { lte: index_js_1.prisma.article.fields.stockMinimum },
            actif: true,
        },
        orderBy: { stockActuel: 'asc' },
    });
    res.json({
        success: true,
        data: articles,
    });
};
exports.getArticlesLowStock = getArticlesLowStock;
//# sourceMappingURL=articleController.js.map