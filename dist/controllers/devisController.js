"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDevisPDF = exports.transformerDevis = exports.envoyerDevisEmail = exports.deleteDevis = exports.updateStatutDevis = exports.updateDevis = exports.createDevis = exports.getDevisById = exports.getDevis = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const index_js_4 = require("../services/index.js");
const getDevis = async (req, res) => {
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
    const [devisList, total] = await Promise.all([
        index_js_1.prisma.devis.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'dateDevis']: sortOrder || 'desc' },
            include: {
                client: {
                    select: { id: true, raisonSociale: true, email: true },
                },
                _count: { select: { lignes: true } },
            },
        }),
        index_js_1.prisma.devis.count({ where }),
    ]);
    res.json({
        success: true,
        data: devisList,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getDevis = getDevis;
const getDevisById = async (req, res) => {
    const { id } = req.params;
    const devis = await index_js_1.prisma.devis.findUnique({
        where: { id },
        include: {
            client: true,
            lignes: {
                include: { article: true },
                orderBy: { ordre: 'asc' },
            },
            createdBy: {
                select: { id: true, nom: true, email: true },
            },
        },
    });
    if (!devis) {
        throw new index_js_2.NotFoundError('Devis');
    }
    res.json({
        success: true,
        data: devis,
    });
};
exports.getDevisById = getDevisById;
const createDevis = async (req, res) => {
    const { clientId, dateValidite, lignes, notes } = req.body;
    const userId = req.user?.userId;
    // Vérifier le client
    const client = await index_js_1.prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
        throw new index_js_2.NotFoundError('Client');
    }
    // Générer le numéro
    const numero = await (0, index_js_3.generateDocumentNumber)('devis');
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
    // Créer le devis
    const devis = await index_js_1.prisma.devis.create({
        data: {
            numero,
            clientId,
            dateValidite: new Date(dateValidite),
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
        data: devis,
        message: 'Devis créé avec succès',
    });
};
exports.createDevis = createDevis;
const updateDevis = async (req, res) => {
    const { id } = req.params;
    const { dateValidite, lignes, notes } = req.body;
    const existing = await index_js_1.prisma.devis.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Devis');
    }
    if (existing.statut !== 'BROUILLON') {
        throw new index_js_2.AppError('Seuls les devis en brouillon peuvent être modifiés', 400);
    }
    let updateData = { notes };
    if (dateValidite) {
        updateData.dateValidite = new Date(dateValidite);
    }
    if (lignes) {
        // Recalculer les lignes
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
        // Supprimer les anciennes lignes et créer les nouvelles
        await index_js_1.prisma.ligneDevis.deleteMany({ where: { devisId: id } });
        await index_js_1.prisma.ligneDevis.createMany({
            data: lignesCalculees.map((l) => ({ ...l, devisId: id })),
        });
    }
    const devis = await index_js_1.prisma.devis.update({
        where: { id },
        data: updateData,
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    res.json({
        success: true,
        data: devis,
        message: 'Devis mis à jour avec succès',
    });
};
exports.updateDevis = updateDevis;
const updateStatutDevis = async (req, res) => {
    const { id } = req.params;
    const { statut } = req.body;
    const existing = await index_js_1.prisma.devis.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Devis');
    }
    const devis = await index_js_1.prisma.devis.update({
        where: { id },
        data: { statut },
    });
    res.json({
        success: true,
        data: devis,
        message: `Statut du devis mis à jour: ${statut}`,
    });
};
exports.updateStatutDevis = updateStatutDevis;
const deleteDevis = async (req, res) => {
    const { id } = req.params;
    const existing = await index_js_1.prisma.devis.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Devis');
    }
    if (existing.statut !== 'BROUILLON') {
        throw new index_js_2.AppError('Seuls les devis en brouillon peuvent être supprimés', 400);
    }
    await index_js_1.prisma.devis.delete({ where: { id } });
    res.json({
        success: true,
        message: 'Devis supprimé avec succès',
    });
};
exports.deleteDevis = deleteDevis;
const envoyerDevisEmail = async (req, res) => {
    const { id } = req.params;
    const { to, subject, message } = req.body;
    const devis = await index_js_1.prisma.devis.findUnique({
        where: { id },
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    if (!devis) {
        throw new index_js_2.NotFoundError('Devis');
    }
    const email = to || devis.client.email;
    if (!email) {
        throw new index_js_2.AppError('Aucune adresse email disponible', 400);
    }
    // Générer le PDF
    const pdfBuffer = await (0, index_js_4.generateDevisPDF)({
        numero: devis.numero,
        date: devis.dateDevis,
        dateValidite: devis.dateValidite,
        client: devis.client,
        lignes: devis.lignes.map((l) => ({
            designation: l.designation,
            quantite: Number(l.quantite),
            prixUnitaireHT: Number(l.prixUnitaireHT),
            tauxTVA: Number(l.tauxTVA),
            montantHT: Number(l.montantHT),
        })),
        totalHT: Number(devis.totalHT),
        totalTVA: Number(devis.totalTVA),
        totalTTC: Number(devis.totalTTC),
        notes: devis.notes,
    });
    // Envoyer l'email
    const success = await (0, index_js_4.sendDevisEmail)(email, devis.numero, devis.client.raisonSociale, Number(devis.totalTTC), devis.dateValidite, pdfBuffer);
    if (success) {
        await index_js_1.prisma.devis.update({
            where: { id },
            data: {
                statut: 'ENVOYE',
            },
        });
    }
    res.json({
        success,
        message: success ? 'Devis envoyé par email avec succès' : 'Erreur lors de l\'envoi de l\'email',
    });
};
exports.envoyerDevisEmail = envoyerDevisEmail;
const transformerDevis = async (req, res) => {
    const { id } = req.params;
    const { type } = req.body; // 'commande' ou 'facture'
    const devis = await index_js_1.prisma.devis.findUnique({
        where: { id },
        include: {
            client: true,
            lignes: true,
        },
    });
    if (!devis) {
        throw new index_js_2.NotFoundError('Devis');
    }
    if (devis.statut !== 'ACCEPTE') {
        throw new index_js_2.AppError('Seuls les devis acceptés peuvent être transformés', 400);
    }
    if (type === 'commande') {
        const numero = await (0, index_js_3.generateDocumentNumber)('commande');
        const commande = await index_js_1.prisma.commande.create({
            data: {
                numero,
                clientId: devis.clientId,
                devisId: devis.id,
                totalHT: devis.totalHT,
                totalTVA: devis.totalTVA,
                totalTTC: devis.totalTTC,
                notes: devis.notes,
                lignes: {
                    create: devis.lignes.map((l) => ({
                        articleId: l.articleId,
                        designation: l.designation,
                        quantite: l.quantite,
                        prixUnitaireHT: l.prixUnitaireHT,
                        tauxTVA: l.tauxTVA,
                        montantHT: l.montantHT,
                        montantTVA: l.montantTVA,
                        montantTTC: l.montantTTC,
                        ordre: l.ordre,
                    })),
                },
            },
            include: { client: true, lignes: true },
        });
        await index_js_1.prisma.devis.update({
            where: { id },
            data: { statut: 'TRANSFORME' },
        });
        res.json({
            success: true,
            data: commande,
            message: 'Devis transformé en commande avec succès',
        });
    }
    else if (type === 'facture') {
        const numero = await (0, index_js_3.generateDocumentNumber)('facture');
        const dateEcheance = new Date();
        dateEcheance.setDate(dateEcheance.getDate() + 30);
        const facture = await index_js_1.prisma.facture.create({
            data: {
                numero,
                clientId: devis.clientId,
                devisId: devis.id,
                dateEcheance,
                totalHT: devis.totalHT,
                totalTVA: devis.totalTVA,
                totalTTC: devis.totalTTC,
                soldeRestant: devis.totalTTC,
                notes: devis.notes,
                lignes: {
                    create: devis.lignes.map((l) => ({
                        articleId: l.articleId,
                        designation: l.designation,
                        quantite: l.quantite,
                        prixUnitaireHT: l.prixUnitaireHT,
                        tauxTVA: l.tauxTVA,
                        montantHT: l.montantHT,
                        montantTVA: l.montantTVA,
                        montantTTC: l.montantTTC,
                        ordre: l.ordre,
                    })),
                },
            },
            include: { client: true, lignes: true },
        });
        await index_js_1.prisma.devis.update({
            where: { id },
            data: { statut: 'TRANSFORME' },
        });
        res.json({
            success: true,
            data: facture,
            message: 'Devis transformé en facture avec succès',
        });
    }
    else {
        throw new index_js_2.AppError('Type de transformation invalide. Utilisez "commande" ou "facture"', 400);
    }
};
exports.transformerDevis = transformerDevis;
const getDevisPDF = async (req, res) => {
    const { id } = req.params;
    const devis = await index_js_1.prisma.devis.findUnique({
        where: { id },
        include: {
            client: true,
            lignes: { include: { article: true } },
        },
    });
    if (!devis) {
        throw new index_js_2.NotFoundError('Devis');
    }
    const pdfBuffer = await (0, index_js_4.generateDevisPDF)({
        numero: devis.numero,
        date: devis.dateDevis,
        dateValidite: devis.dateValidite,
        client: devis.client,
        lignes: devis.lignes.map((l) => ({
            designation: l.designation,
            quantite: Number(l.quantite),
            prixUnitaireHT: Number(l.prixUnitaireHT),
            tauxTVA: Number(l.tauxTVA),
            montantHT: Number(l.montantHT),
        })),
        totalHT: Number(devis.totalHT),
        totalTVA: Number(devis.totalTVA),
        totalTTC: Number(devis.totalTTC),
        notes: devis.notes,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${devis.numero}.pdf"`);
    res.send(pdfBuffer);
};
exports.getDevisPDF = getDevisPDF;
//# sourceMappingURL=devisController.js.map