"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClientStats = exports.deleteClient = exports.updateClient = exports.createClient = exports.getClientById = exports.getClients = void 0;
const index_js_1 = require("../config/index.js");
const index_js_2 = require("../middlewares/index.js");
const index_js_3 = require("../utils/index.js");
const getClients = async (req, res) => {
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
    const [clients, total] = await Promise.all([
        index_js_1.prisma.client.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [sortBy || 'createdAt']: sortOrder || 'desc' },
            include: {
                _count: {
                    select: {
                        factures: true,
                        commandes: true,
                    },
                },
            },
        }),
        index_js_1.prisma.client.count({ where }),
    ]);
    res.json({
        success: true,
        data: clients,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};
exports.getClients = getClients;
const getClientById = async (req, res) => {
    const { id } = req.params;
    const client = await index_js_1.prisma.client.findUnique({
        where: { id },
        include: {
            factures: {
                orderBy: { dateFacture: 'desc' },
                take: 10,
                select: {
                    id: true,
                    numero: true,
                    dateFacture: true,
                    totalTTC: true,
                    soldeRestant: true,
                    statut: true,
                },
            },
            commandes: {
                orderBy: { dateCommande: 'desc' },
                take: 10,
                select: {
                    id: true,
                    numero: true,
                    dateCommande: true,
                    totalTTC: true,
                    statut: true,
                },
            },
            devis: {
                orderBy: { dateDevis: 'desc' },
                take: 10,
                select: {
                    id: true,
                    numero: true,
                    dateDevis: true,
                    totalTTC: true,
                    statut: true,
                },
            },
            _count: {
                select: {
                    factures: true,
                    commandes: true,
                    devis: true,
                    reglements: true,
                },
            },
        },
    });
    if (!client) {
        throw new index_js_2.NotFoundError('Client');
    }
    // Calcul du solde client (total des factures impayées)
    const soldeClient = await index_js_1.prisma.facture.aggregate({
        where: {
            clientId: id,
            statut: { in: ['EMISE', 'PARTIELLEMENT_PAYEE', 'IMPAYEE'] },
        },
        _sum: { soldeRestant: true },
    });
    res.json({
        success: true,
        data: {
            ...client,
            soldeClient: soldeClient._sum.soldeRestant || 0,
        },
    });
};
exports.getClientById = getClientById;
const createClient = async (req, res) => {
    const data = req.body;
    const code = await (0, index_js_3.generateClientCode)();
    const client = await index_js_1.prisma.client.create({
        data: {
            ...data,
            code,
            plafondCredit: data.plafondCredit ? data.plafondCredit : null,
        },
    });
    res.status(201).json({
        success: true,
        data: client,
        message: 'Client créé avec succès',
    });
};
exports.createClient = createClient;
const updateClient = async (req, res) => {
    const { id } = req.params;
    const data = req.body;
    const existingClient = await index_js_1.prisma.client.findUnique({ where: { id } });
    if (!existingClient) {
        throw new index_js_2.NotFoundError('Client');
    }
    const client = await index_js_1.prisma.client.update({
        where: { id },
        data,
    });
    res.json({
        success: true,
        data: client,
        message: 'Client mis à jour avec succès',
    });
};
exports.updateClient = updateClient;
const deleteClient = async (req, res) => {
    const { id } = req.params;
    const existingClient = await index_js_1.prisma.client.findUnique({ where: { id } });
    if (!existingClient) {
        throw new index_js_2.NotFoundError('Client');
    }
    // Vérifier s'il y a des documents liés
    const hasDocuments = await index_js_1.prisma.facture.findFirst({ where: { clientId: id } });
    if (hasDocuments) {
        // Désactiver au lieu de supprimer
        await index_js_1.prisma.client.update({
            where: { id },
            data: { actif: false },
        });
        res.json({
            success: true,
            message: 'Client désactivé (des documents sont liés)',
        });
        return;
    }
    await index_js_1.prisma.client.delete({ where: { id } });
    res.json({
        success: true,
        message: 'Client supprimé avec succès',
    });
};
exports.deleteClient = deleteClient;
const getClientStats = async (req, res) => {
    const { id } = req.params;
    const [totalFactures, totalPaye, facturesImpayees] = await Promise.all([
        index_js_1.prisma.facture.aggregate({
            where: { clientId: id },
            _sum: { totalTTC: true },
            _count: true,
        }),
        index_js_1.prisma.reglement.aggregate({
            where: { clientId: id },
            _sum: { montant: true },
        }),
        index_js_1.prisma.facture.count({
            where: {
                clientId: id,
                statut: { in: ['EMISE', 'PARTIELLEMENT_PAYEE', 'IMPAYEE'] },
            },
        }),
    ]);
    res.json({
        success: true,
        data: {
            totalFactures: totalFactures._sum.totalTTC || 0,
            nombreFactures: totalFactures._count,
            totalPaye: totalPaye._sum.montant || 0,
            facturesImpayees,
            solde: Number(totalFactures._sum.totalTTC || 0) - Number(totalPaye._sum.montant || 0),
        },
    });
};
exports.getClientStats = getClientStats;
//# sourceMappingURL=clientController.js.map