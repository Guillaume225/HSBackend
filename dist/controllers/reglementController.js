"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReglementsByFacture = exports.deleteReglement = exports.updateReglement = exports.createReglement = exports.getReglementById = exports.getReglements = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const getReglements = async (req, res) => {
    const { page, limit, search, sortBy, sortOrder } = req.query;
    const factureId = req.query.factureId;
    const mode = req.query.mode;
    const skip = (page - 1) * limit;
    const where = {};
    if (search) {
        where.OR = [
            { reference: { contains: search } },
            { facture: { numero: { contains: search } } },
            { facture: { client: { raisonSociale: { contains: search } } } },
        ];
    }
    if (factureId) {
        where.factureId = factureId;
    }
    if (mode) {
        where.mode = mode;
    }
    const [reglements, total] = await Promise.all([
        index_js_1.prisma.reglement.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'dateReglement']: sortOrder || 'desc' },
            include: {
                facture: {
                    select: {
                        id: true,
                        numero: true,
                        totalTTC: true,
                        client: { select: { id: true, raisonSociale: true } },
                    },
                },
            },
        }),
        index_js_1.prisma.reglement.count({ where }),
    ]);
    res.json({
        success: true,
        data: reglements,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getReglements = getReglements;
const getReglementById = async (req, res) => {
    const { id } = req.params;
    const reglement = await index_js_1.prisma.reglement.findUnique({
        where: { id },
        include: {
            facture: {
                include: {
                    client: true,
                    lignes: true,
                },
            },
        },
    });
    if (!reglement) {
        throw new index_js_2.NotFoundError('Règlement');
    }
    res.json({
        success: true,
        data: reglement,
    });
};
exports.getReglementById = getReglementById;
const createReglement = async (req, res) => {
    const { factureId, montant, mode, reference, dateReglement, banque, notes } = req.body;
    // Vérifier la facture
    const facture = await index_js_1.prisma.facture.findUnique({
        where: { id: factureId },
        include: { reglements: true },
    });
    if (!facture) {
        throw new index_js_2.NotFoundError('Facture');
    }
    if (facture.statut === 'ANNULEE') {
        throw new index_js_2.AppError('Impossible d\'ajouter un règlement à une facture annulée', 400);
    }
    // Calculer le solde actuel
    const soldeActuel = Number(facture.soldeRestant);
    const montantReglement = Number(montant);
    if (montantReglement > soldeActuel) {
        throw new index_js_2.AppError(`Le montant du règlement (${montantReglement} €) dépasse le solde restant (${soldeActuel} €)`, 400);
    }
    // Créer le règlement
    const reglement = await index_js_1.prisma.reglement.create({
        data: {
            factureId,
            clientId: facture.clientId,
            montant: montantReglement,
            mode,
            reference,
            dateReglement: dateReglement ? new Date(dateReglement) : new Date(),
            banque,
            notes,
        },
        include: {
            facture: {
                include: { client: true },
            },
        },
    });
    // Mettre à jour la facture
    const nouveauSolde = soldeActuel - montantReglement;
    const nouveauStatut = (0, index_js_3.determinerStatutFacture)(Number(facture.totalTTC), nouveauSolde);
    await index_js_1.prisma.facture.update({
        where: { id: factureId },
        data: {
            soldeRestant: nouveauSolde,
            statut: nouveauStatut,
        },
    });
    res.status(201).json({
        success: true,
        data: reglement,
        message: 'Règlement enregistré avec succès',
    });
};
exports.createReglement = createReglement;
const updateReglement = async (req, res) => {
    const { id } = req.params;
    const { mode, reference, dateReglement, banque, notes } = req.body;
    const existing = await index_js_1.prisma.reglement.findUnique({ where: { id } });
    if (!existing) {
        throw new index_js_2.NotFoundError('Règlement');
    }
    // On ne peut pas modifier le montant d'un règlement
    const reglement = await index_js_1.prisma.reglement.update({
        where: { id },
        data: {
            ...(mode && { mode }),
            ...(reference && { reference }),
            ...(dateReglement && { dateReglement: new Date(dateReglement) }),
            ...(banque !== undefined && { banque }),
            ...(notes !== undefined && { notes }),
        },
        include: {
            facture: { include: { client: true } },
        },
    });
    res.json({
        success: true,
        data: reglement,
        message: 'Règlement mis à jour avec succès',
    });
};
exports.updateReglement = updateReglement;
const deleteReglement = async (req, res) => {
    const { id } = req.params;
    const existing = await index_js_1.prisma.reglement.findUnique({
        where: { id },
        include: { facture: true },
    });
    if (!existing) {
        throw new index_js_2.NotFoundError('Règlement');
    }
    // Supprimer le règlement
    await index_js_1.prisma.reglement.delete({ where: { id } });
    // Recalculer le solde de la facture
    const reglements = await index_js_1.prisma.reglement.findMany({
        where: { factureId: existing.factureId },
    });
    const totalRegle = reglements.reduce((sum, r) => sum + Number(r.montant), 0);
    const nouveauSolde = Number(existing.facture.totalTTC) - totalRegle;
    const nouveauStatut = (0, index_js_3.determinerStatutFacture)(Number(existing.facture.totalTTC), nouveauSolde);
    await index_js_1.prisma.facture.update({
        where: { id: existing.factureId },
        data: {
            soldeRestant: nouveauSolde,
            statut: nouveauStatut,
        },
    });
    res.json({
        success: true,
        message: 'Règlement supprimé avec succès',
    });
};
exports.deleteReglement = deleteReglement;
const getReglementsByFacture = async (req, res) => {
    const { factureId } = req.params;
    const facture = await index_js_1.prisma.facture.findUnique({
        where: { id: factureId },
        include: {
            client: { select: { raisonSociale: true } },
            reglements: {
                orderBy: { dateReglement: 'desc' },
            },
        },
    });
    if (!facture) {
        throw new index_js_2.NotFoundError('Facture');
    }
    const totalRegle = facture.reglements.reduce((sum, r) => sum + Number(r.montant), 0);
    res.json({
        success: true,
        data: {
            facture: {
                id: facture.id,
                numero: facture.numero,
                client: facture.client.raisonSociale,
                totalTTC: facture.totalTTC,
                soldeRestant: facture.soldeRestant,
                totalRegle,
            },
            reglements: facture.reglements,
        },
    });
};
exports.getReglementsByFacture = getReglementsByFacture;
//# sourceMappingURL=reglementController.js.map