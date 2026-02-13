"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBonLivraisonPDF = exports.deleteBonLivraison = exports.updateBonLivraison = exports.createBonLivraison = exports.getBonLivraisonById = exports.getBonsLivraison = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const index_js_4 = require("../services/index.js");
const getBonsLivraison = async (req, res) => {
    const { page, limit, search, sortBy, sortOrder } = req.query;
    const statut = req.query.statut;
    const clientId = req.query.clientId;
    const skip = (page - 1) * limit;
    const where = {};
    if (search) {
        where.OR = [
            { numero: { contains: search } },
            { client: { raisonSociale: { contains: search } } },
            { commande: { numero: { contains: search } } },
        ];
    }
    if (statut) {
        where.statut = statut;
    }
    if (clientId) {
        where.clientId = clientId;
    }
    const [bonsLivraison, total] = await Promise.all([
        index_js_1.prisma.bonLivraison.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'dateLivraison']: sortOrder || 'desc' },
            include: {
                client: { select: { id: true, raisonSociale: true } },
                commande: { select: { id: true, numero: true } },
                _count: { select: { lignes: true } },
            },
        }),
        index_js_1.prisma.bonLivraison.count({ where }),
    ]);
    res.json({
        success: true,
        data: bonsLivraison,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getBonsLivraison = getBonsLivraison;
const getBonLivraisonById = async (req, res) => {
    const { id } = req.params;
    const bonLivraison = await index_js_1.prisma.bonLivraison.findUnique({
        where: { id },
        include: {
            client: true,
            commande: {
                include: {
                    lignes: { include: { article: true } },
                },
            },
            lignes: {
                include: { article: true },
                orderBy: { ordre: 'asc' },
            },
            facture: { select: { id: true, numero: true } },
        },
    });
    if (!bonLivraison) {
        throw new index_js_2.NotFoundError('Bon de livraison');
    }
    res.json({
        success: true,
        data: bonLivraison,
    });
};
exports.getBonLivraisonById = getBonLivraisonById;
const createBonLivraison = async (req, res) => {
    const { commandeId, adresseLivraison, lignes, notes } = req.body;
    // Vérifier la commande
    const commande = await index_js_1.prisma.commande.findUnique({
        where: { id: commandeId },
        include: { client: true, lignes: true },
    });
    if (!commande) {
        throw new index_js_2.NotFoundError('Commande');
    }
    if (commande.statut === 'ANNULEE') {
        throw new index_js_2.AppError('Impossible de créer un BL pour une commande annulée', 400);
    }
    // Générer le numéro
    const numero = await (0, index_js_3.generateDocumentNumber)('bonLivraison');
    // Créer le bon de livraison
    const bonLivraison = await index_js_1.prisma.bonLivraison.create({
        data: {
            numero,
            commandeId,
            clientId: commande.clientId,
            adresseLivraison: adresseLivraison || commande.client.adresse,
            notes,
            lignes: {
                create: lignes.map((l, index) => ({
                    articleId: l.articleId,
                    designation: l.designation || commande.lignes.find((cl) => cl.articleId === l.articleId)?.designation || '',
                    quantite: l.quantite,
                    ordre: index,
                })),
            },
        },
        include: {
            client: true,
            commande: true,
            lignes: { include: { article: true } },
        },
    });
    // Mettre à jour les quantités livrées sur la commande
    for (const ligne of lignes) {
        await index_js_1.prisma.ligneCommande.updateMany({
            where: {
                commandeId,
                articleId: ligne.articleId,
            },
            data: {
                quantiteLivree: { increment: ligne.quantite },
            },
        });
    }
    // Vérifier si la commande est complètement livrée
    const lignesCommande = await index_js_1.prisma.ligneCommande.findMany({
        where: { commandeId },
    });
    const toutLivre = lignesCommande.every((l) => Number(l.quantiteLivree) >= Number(l.quantite));
    if (toutLivre) {
        await index_js_1.prisma.commande.update({
            where: { id: commandeId },
            data: { statut: 'LIVREE' },
        });
    }
    res.status(201).json({
        success: true,
        data: bonLivraison,
        message: 'Bon de livraison créé avec succès',
    });
};
exports.createBonLivraison = createBonLivraison;
const updateBonLivraison = async (req, res) => {
    const { id } = req.params;
    const { adresseLivraison, statut, notes } = req.body;
    const existing = await index_js_1.prisma.bonLivraison.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Bon de livraison');
    }
    const bonLivraison = await index_js_1.prisma.bonLivraison.update({
        where: { id },
        data: {
            ...(adresseLivraison && { adresseLivraison }),
            ...(statut && { statut }),
            ...(notes !== undefined && { notes }),
        },
        include: {
            client: true,
            commande: true,
            lignes: { include: { article: true } },
        },
    });
    res.json({
        success: true,
        data: bonLivraison,
        message: 'Bon de livraison mis à jour avec succès',
    });
};
exports.updateBonLivraison = updateBonLivraison;
const deleteBonLivraison = async (req, res) => {
    const { id } = req.params;
    const existing = await index_js_1.prisma.bonLivraison.findUnique({
        where: { id },
        include: { facture: true, lignes: true },
    });
    if (!existing) {
        throw new index_js_2.NotFoundError('Bon de livraison');
    }
    if (existing.facture) {
        throw new index_js_2.AppError('Impossible de supprimer un BL facturé', 400);
    }
    if (existing.statut === 'LIVRE') {
        throw new index_js_2.AppError('Impossible de supprimer un BL déjà livré', 400);
    }
    // Annuler les quantités livrées sur la commande
    for (const ligne of existing.lignes) {
        await index_js_1.prisma.ligneCommande.updateMany({
            where: {
                commandeId: existing.commandeId,
                articleId: ligne.articleId,
            },
            data: {
                quantiteLivree: { decrement: Number(ligne.quantite) },
            },
        });
    }
    await index_js_1.prisma.bonLivraison.delete({ where: { id } });
    res.json({
        success: true,
        message: 'Bon de livraison supprimé avec succès',
    });
};
exports.deleteBonLivraison = deleteBonLivraison;
const getBonLivraisonPDF = async (req, res) => {
    const { id } = req.params;
    const bl = await index_js_1.prisma.bonLivraison.findUnique({
        where: { id },
        include: {
            client: true,
            commande: true,
            lignes: { include: { article: true } },
        },
    });
    if (!bl) {
        throw new index_js_2.NotFoundError('Bon de livraison');
    }
    const pdfBuffer = await (0, index_js_4.generateBonLivraisonPDF)({
        numero: bl.numero,
        date: bl.dateLivraison,
        client: bl.client,
        lignes: bl.lignes.map((l) => ({
            designation: l.designation,
            quantite: Number(l.quantite),
            prixUnitaireHT: 0,
            tauxTVA: 0,
            montantHT: 0,
        })),
        totalHT: 0,
        totalTVA: 0,
        totalTTC: 0,
        notes: bl.notes,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${bl.numero}.pdf"`);
    res.send(pdfBuffer);
};
exports.getBonLivraisonPDF = getBonLivraisonPDF;
//# sourceMappingURL=bonLivraisonController.js.map