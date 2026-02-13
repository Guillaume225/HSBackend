"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCommande = exports.updateStatutCommande = exports.updateCommande = exports.createCommande = exports.getCommandeById = exports.getCommandes = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const getCommandes = async (req, res) => {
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
    const [commandes, total] = await Promise.all([
        index_js_1.prisma.commande.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'dateCommande']: sortOrder || 'desc' },
            include: {
                client: {
                    select: { id: true, raisonSociale: true },
                },
                _count: { select: { lignes: true, bonsLivraison: true } },
            },
        }),
        index_js_1.prisma.commande.count({ where }),
    ]);
    res.json({
        success: true,
        data: commandes,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getCommandes = getCommandes;
const getCommandeById = async (req, res) => {
    const { id } = req.params;
    const commande = await index_js_1.prisma.commande.findUnique({
        where: { id },
        include: {
            client: true,
            devis: { select: { id: true, numero: true } },
            lignes: {
                include: { article: true },
                orderBy: { ordre: 'asc' },
            },
            bonsLivraison: {
                select: { id: true, numero: true, dateLivraison: true, statut: true },
            },
            factures: { select: { id: true, numero: true } },
            createdBy: {
                select: { id: true, nom: true },
            },
        },
    });
    if (!commande) {
        throw new index_js_2.NotFoundError('Commande');
    }
    res.json({
        success: true,
        data: commande,
    });
};
exports.getCommandeById = getCommandeById;
const createCommande = async (req, res) => {
    const { clientId, devisId, lignes, notes } = req.body;
    const userId = req.user?.userId;
    // Vérifier le client
    const client = await index_js_1.prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
        throw new index_js_2.NotFoundError('Client');
    }
    // Générer le numéro
    const numero = await (0, index_js_3.generateDocumentNumber)('commande');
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
    // Créer la commande
    const commande = await index_js_1.prisma.commande.create({
        data: {
            numero,
            clientId,
            devisId,
            ...totaux,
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
    res.status(201).json({
        success: true,
        data: commande,
        message: 'Commande créée avec succès',
    });
};
exports.createCommande = createCommande;
const updateCommande = async (req, res) => {
    const { id } = req.params;
    const { lignes, notes } = req.body;
    const existing = await index_js_1.prisma.commande.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Commande');
    }
    if (existing.statut !== 'EN_COURS') {
        throw new index_js_2.AppError('Seules les commandes en cours peuvent être modifiées', 400);
    }
    let updateData = { notes };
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
        updateData = { ...updateData, ...totaux };
        await index_js_1.prisma.ligneCommande.deleteMany({ where: { commandeId: id } });
        await index_js_1.prisma.ligneCommande.createMany({
            data: lignesCalculees.map((l) => ({ ...l, commandeId: id })),
        });
    }
    const commande = await index_js_1.prisma.commande.update({
        where: { id },
        data: updateData,
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    res.json({
        success: true,
        data: commande,
        message: 'Commande mise à jour avec succès',
    });
};
exports.updateCommande = updateCommande;
const updateStatutCommande = async (req, res) => {
    const { id } = req.params;
    const { statut } = req.body;
    const existing = await index_js_1.prisma.commande.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Commande');
    }
    const commande = await index_js_1.prisma.commande.update({
        where: { id },
        data: { statut },
    });
    res.json({
        success: true,
        data: commande,
        message: `Statut de la commande mis à jour: ${statut}`,
    });
};
exports.updateStatutCommande = updateStatutCommande;
const deleteCommande = async (req, res) => {
    const { id } = req.params;
    const existing = await index_js_1.prisma.commande.findUnique({
        where: { id },
        include: { _count: { select: { bonsLivraison: true } } },
    });
    if (!existing) {
        throw new index_js_2.NotFoundError('Commande');
    }
    if (existing._count.bonsLivraison > 0) {
        throw new index_js_2.AppError('Impossible de supprimer une commande avec des bons de livraison', 400);
    }
    if (existing.statut !== 'EN_COURS') {
        throw new index_js_2.AppError('Seules les commandes en cours peuvent être supprimées', 400);
    }
    await index_js_1.prisma.commande.delete({ where: { id } });
    res.json({
        success: true,
        message: 'Commande supprimée avec succès',
    });
};
exports.deleteCommande = deleteCommande;
//# sourceMappingURL=commandeController.js.map