"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFacturesImpayees = exports.envoyerFactureEmail = exports.getFacturePDF = exports.deleteFacture = exports.updateFacture = exports.createFacture = exports.getFactureById = exports.getFactures = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const index_js_4 = require("../services/index.js");
const getFactures = async (req, res) => {
    const { page, limit, search, sortBy, sortOrder } = req.query;
    const statut = req.query.statut;
    const clientId = req.query.clientId;
    const skip = (page - 1) * limit;
    const where = {};
    if (search) {
        where.OR = [
            { numero: { contains: search } },
            { client: { raisonSociale: { contains: search } } },
        ];
    }
    if (statut) {
        where.statut = statut;
    }
    if (clientId) {
        where.clientId = clientId;
    }
    const [factures, total] = await Promise.all([
        index_js_1.prisma.facture.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'dateFacture']: sortOrder || 'desc' },
            include: {
                client: { select: { id: true, raisonSociale: true } },
                _count: { select: { lignes: true, reglements: true } },
            },
        }),
        index_js_1.prisma.facture.count({ where }),
    ]);
    res.json({
        success: true,
        data: factures,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getFactures = getFactures;
const getFactureById = async (req, res) => {
    const { id } = req.params;
    const facture = await index_js_1.prisma.facture.findUnique({
        where: { id },
        include: {
            client: true,
            devis: { select: { id: true, numero: true } },
            commande: { select: { id: true, numero: true } },
            bonLivraison: { select: { id: true, numero: true } },
            lignes: {
                include: { article: true },
                orderBy: { ordre: 'asc' },
            },
            reglements: {
                orderBy: { dateReglement: 'desc' },
            },
            createdBy: { select: { id: true, nom: true } },
        },
    });
    if (!facture) {
        throw new index_js_2.NotFoundError('Facture');
    }
    res.json({
        success: true,
        data: facture,
    });
};
exports.getFactureById = getFactureById;
const createFacture = async (req, res) => {
    const { clientId, devisId, commandeId, bonLivraisonId, dateEcheance, lignes, mentionsLegales, notes } = req.body;
    const userId = req.user?.userId;
    // Vérifier le client
    const client = await index_js_1.prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
        throw new index_js_2.NotFoundError('Client');
    }
    // Générer le numéro
    const numero = await (0, index_js_3.generateDocumentNumber)('facture');
    // Calculer les lignes
    const lignesCalculees = await Promise.all(lignes.map(async (ligne, index) => {
        const article = await index_js_1.prisma.article.findUnique({ where: { id: ligne.articleId } });
        if (!article) {
            throw new index_js_2.NotFoundError(`Article ${ligne.articleId}`);
        }
        const prixHT = ligne.prixUnitaireHT ?? Number(article.prixUnitaireHT);
        const tva = ligne.tauxTVA ?? Number(article.tauxTVA);
        const calcul = (0, index_js_3.calculerLigne)({
            quantite: ligne.quantite,
            prixUnitaireHT: prixHT,
            tauxTVA: tva,
        });
        return {
            articleId: ligne.articleId,
            designation: ligne.designation || article.designation,
            quantite: ligne.quantite,
            prixUnitaireHT: prixHT,
            tauxTVA: tva,
            ...calcul,
            ordre: index,
        };
    }));
    const totaux = (0, index_js_3.calculerTotaux)(lignesCalculees);
    // Créer la facture
    const facture = await index_js_1.prisma.facture.create({
        data: {
            numero,
            clientId,
            devisId,
            commandeId,
            bonLivraisonId,
            dateEcheance: new Date(dateEcheance),
            ...totaux,
            soldeRestant: totaux.totalTTC,
            mentionsLegales,
            notes,
            createdById: userId,
            lignes: {
                create: lignesCalculees,
            },
        },
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    // Mettre à jour le statut de la commande si liée
    if (commandeId) {
        await index_js_1.prisma.commande.update({
            where: { id: commandeId },
            data: { statut: 'FACTUREE' },
        });
    }
    res.status(201).json({
        success: true,
        data: facture,
        message: 'Facture créée avec succès',
    });
};
exports.createFacture = createFacture;
const updateFacture = async (req, res) => {
    const { id } = req.params;
    const { dateEcheance, lignes, mentionsLegales, notes } = req.body;
    const existing = await index_js_1.prisma.facture.findUnique({
        where: { id },
        include: { reglements: true },
    });
    if (!existing) {
        throw new index_js_2.NotFoundError('Facture');
    }
    if (existing.reglements.length > 0) {
        throw new index_js_2.AppError('Impossible de modifier une facture avec des règlements', 400);
    }
    let updateData = { mentionsLegales, notes };
    if (dateEcheance) {
        updateData.dateEcheance = new Date(dateEcheance);
    }
    if (lignes) {
        const lignesCalculees = await Promise.all(lignes.map(async (ligne, index) => {
            const article = await index_js_1.prisma.article.findUnique({ where: { id: ligne.articleId } });
            if (!article) {
                throw new index_js_2.NotFoundError(`Article ${ligne.articleId}`);
            }
            const prixHT = ligne.prixUnitaireHT ?? Number(article.prixUnitaireHT);
            const tva = ligne.tauxTVA ?? Number(article.tauxTVA);
            const calcul = (0, index_js_3.calculerLigne)({
                quantite: ligne.quantite,
                prixUnitaireHT: prixHT,
                tauxTVA: tva,
            });
            return {
                articleId: ligne.articleId,
                designation: ligne.designation || article.designation,
                quantite: ligne.quantite,
                prixUnitaireHT: prixHT,
                tauxTVA: tva,
                ...calcul,
                ordre: index,
            };
        }));
        const totaux = (0, index_js_3.calculerTotaux)(lignesCalculees);
        updateData = { ...updateData, ...totaux, soldeRestant: totaux.totalTTC };
        await index_js_1.prisma.ligneFacture.deleteMany({ where: { factureId: id } });
        await index_js_1.prisma.ligneFacture.createMany({
            data: lignesCalculees.map((l) => ({ ...l, factureId: id })),
        });
    }
    const facture = await index_js_1.prisma.facture.update({
        where: { id },
        data: updateData,
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    res.json({
        success: true,
        data: facture,
        message: 'Facture mise à jour avec succès',
    });
};
exports.updateFacture = updateFacture;
const deleteFacture = async (req, res) => {
    const { id } = req.params;
    const existing = await index_js_1.prisma.facture.findUnique({
        where: { id },
        include: { reglements: true },
    });
    if (!existing) {
        throw new index_js_2.NotFoundError('Facture');
    }
    if (existing.reglements.length > 0) {
        throw new index_js_2.AppError('Impossible de supprimer une facture avec des règlements', 400);
    }
    await index_js_1.prisma.facture.delete({ where: { id } });
    res.json({
        success: true,
        message: 'Facture supprimée avec succès',
    });
};
exports.deleteFacture = deleteFacture;
const getFacturePDF = async (req, res) => {
    const { id } = req.params;
    const facture = await index_js_1.prisma.facture.findUnique({
        where: { id },
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    if (!facture) {
        throw new index_js_2.NotFoundError('Facture');
    }
    const pdfBuffer = await (0, index_js_4.generateFacturePDF)({
        numero: facture.numero,
        date: facture.dateFacture,
        dateEcheance: facture.dateEcheance,
        client: facture.client,
        lignes: facture.lignes.map((l) => ({
            designation: l.designation,
            quantite: Number(l.quantite),
            prixUnitaireHT: Number(l.prixUnitaireHT),
            tauxTVA: Number(l.tauxTVA),
            montantHT: Number(l.montantHT),
        })),
        totalHT: Number(facture.totalHT),
        totalTVA: Number(facture.totalTVA),
        totalTTC: Number(facture.totalTTC),
        notes: facture.notes,
        mentionsLegales: facture.mentionsLegales,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${facture.numero}.pdf"`);
    res.send(pdfBuffer);
};
exports.getFacturePDF = getFacturePDF;
const envoyerFactureEmail = async (req, res) => {
    const { id } = req.params;
    const { to } = req.body;
    const facture = await index_js_1.prisma.facture.findUnique({
        where: { id },
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    if (!facture) {
        throw new index_js_2.NotFoundError('Facture');
    }
    const email = to || facture.client.email;
    if (!email) {
        throw new index_js_2.AppError('Aucune adresse email disponible', 400);
    }
    const pdfBuffer = await (0, index_js_4.generateFacturePDF)({
        numero: facture.numero,
        date: facture.dateFacture,
        dateEcheance: facture.dateEcheance,
        client: facture.client,
        lignes: facture.lignes.map((l) => ({
            designation: l.designation,
            quantite: Number(l.quantite),
            prixUnitaireHT: Number(l.prixUnitaireHT),
            tauxTVA: Number(l.tauxTVA),
            montantHT: Number(l.montantHT),
        })),
        totalHT: Number(facture.totalHT),
        totalTVA: Number(facture.totalTVA),
        totalTTC: Number(facture.totalTTC),
        notes: facture.notes,
        mentionsLegales: facture.mentionsLegales,
    });
    const success = await (0, index_js_4.sendFactureEmail)(email, facture.numero, facture.client.raisonSociale, Number(facture.totalTTC), facture.dateEcheance, pdfBuffer);
    res.json({
        success,
        message: success ? 'Facture envoyée par email avec succès' : 'Erreur lors de l\'envoi de l\'email',
    });
};
exports.envoyerFactureEmail = envoyerFactureEmail;
const getFacturesImpayees = async (req, res) => {
    const factures = await index_js_1.prisma.facture.findMany({
        where: {
            statut: { in: ['EMISE', 'PARTIELLEMENT_PAYEE', 'IMPAYEE'] },
        },
        include: {
            client: { select: { id: true, raisonSociale: true } },
        },
        orderBy: { dateEcheance: 'asc' },
    });
    res.json({
        success: true,
        data: factures,
    });
};
exports.getFacturesImpayees = getFacturesImpayees;
//# sourceMappingURL=factureController.js.map