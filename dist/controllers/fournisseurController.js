"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteFournisseur = exports.updateFournisseur = exports.createFournisseur = exports.getFournisseurById = exports.getFournisseurs = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const getFournisseurs = async (req, res) => {
    const { page, limit, search, sortBy, sortOrder } = req.query;
    const skip = (page - 1) * limit;
    const where = search
        ? {
            OR: [
                { raisonSociale: { contains: search } },
                { nom: { contains: search } },
                { email: { contains: search } },
                { code: { contains: search } },
            ],
        }
        : {};
    const [fournisseurs, total] = await Promise.all([
        index_js_1.prisma.fournisseur.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'createdAt']: sortOrder || 'desc' },
            include: {
                _count: {
                    select: { facturesFournisseur: true },
                },
            },
        }),
        index_js_1.prisma.fournisseur.count({ where }),
    ]);
    res.json({
        success: true,
        data: fournisseurs,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getFournisseurs = getFournisseurs;
const getFournisseurById = async (req, res) => {
    const { id } = req.params;
    const fournisseur = await index_js_1.prisma.fournisseur.findUnique({
        where: { id },
        include: {
            facturesFournisseur: {
                orderBy: { dateFacture: 'desc' },
                take: 10,
            },
            _count: {
                select: { facturesFournisseur: true },
            },
        },
    });
    if (!fournisseur) {
        throw new index_js_2.NotFoundError('Fournisseur');
    }
    // Calcul du solde fournisseur
    const soldeFournisseur = await index_js_1.prisma.factureFournisseur.aggregate({
        where: {
            fournisseurId: id,
            statut: { in: ['A_PAYER', 'PARTIELLEMENT_PAYEE'] },
        },
        _sum: { soldeRestant: true },
    });
    res.json({
        success: true,
        data: {
            ...fournisseur,
            soldeFournisseur: soldeFournisseur._sum.soldeRestant || 0,
        },
    });
};
exports.getFournisseurById = getFournisseurById;
const createFournisseur = async (req, res) => {
    const data = req.body;
    const code = await (0, index_js_3.generateFournisseurCode)();
    const fournisseur = await index_js_1.prisma.fournisseur.create({
        data: {
            ...data,
            code,
        },
    });
    res.status(201).json({
        success: true,
        data: fournisseur,
        message: 'Fournisseur créé avec succès',
    });
};
exports.createFournisseur = createFournisseur;
const updateFournisseur = async (req, res) => {
    const { id } = req.params;
    const data = req.body;
    const existing = await index_js_1.prisma.fournisseur.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Fournisseur');
    }
    const fournisseur = await index_js_1.prisma.fournisseur.update({
        where: { id },
        data,
    });
    res.json({
        success: true,
        data: fournisseur,
        message: 'Fournisseur mis à jour avec succès',
    });
};
exports.updateFournisseur = updateFournisseur;
const deleteFournisseur = async (req, res) => {
    const { id } = req.params;
    const existing = await index_js_1.prisma.fournisseur.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Fournisseur');
    }
    const hasFactures = await index_js_1.prisma.factureFournisseur.findFirst({ where: { fournisseurId: id } });
    if (hasFactures) {
        await index_js_1.prisma.fournisseur.update({
            where: { id },
            data: { actif: false },
        });
        res.json({
            success: true,
            message: 'Fournisseur désactivé (des factures sont liées)',
        });
        return;
    }
    await index_js_1.prisma.fournisseur.delete({ where: { id } });
    res.json({
        success: true,
        message: 'Fournisseur supprimé avec succès',
    });
};
exports.deleteFournisseur = deleteFournisseur;
//# sourceMappingURL=fournisseurController.js.map