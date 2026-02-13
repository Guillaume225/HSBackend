"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getResumeFinancier = exports.getDashboardStats = void 0;
const index_js_1 = require("../config/index.js");
const getDashboardStats = async (req, res) => {
    const dateDebut = req.query.dateDebut ? new Date(req.query.dateDebut) : null;
    const dateFin = req.query.dateFin ? new Date(req.query.dateFin) : null;
    // Définir la période si spécifiée
    const dateFilter = dateDebut && dateFin ? {
        gte: dateDebut,
        lte: dateFin,
    } : undefined;
    // Récupérer toutes les stats en parallèle
    const [totalClients, totalFournisseurs, totalArticles, 
    // Devis
    totalDevis, devisBrouillon, devisEnvoyes, devisAcceptes, devisRefuses, 
    // Commandes
    totalCommandes, commandesEnCours, commandesTerminees, 
    // Factures
    totalFactures, facturesEmises, facturesPayees, facturesImpayees, 
    // Montants
    chiffreAffaires, encaissements, articlesLowStock,] = await Promise.all([
        // Entités
        index_js_1.prisma.client.count({ where: { actif: true } }),
        index_js_1.prisma.fournisseur.count({ where: { actif: true } }),
        index_js_1.prisma.article.count({ where: { actif: true } }),
        // Devis
        index_js_1.prisma.devis.count({ where: dateFilter ? { dateDevis: dateFilter } : undefined }),
        index_js_1.prisma.devis.count({ where: { statut: 'BROUILLON', ...(dateFilter && { dateDevis: dateFilter }) } }),
        index_js_1.prisma.devis.count({ where: { statut: 'ENVOYE', ...(dateFilter && { dateDevis: dateFilter }) } }),
        index_js_1.prisma.devis.count({ where: { statut: 'ACCEPTE', ...(dateFilter && { dateDevis: dateFilter }) } }),
        index_js_1.prisma.devis.count({ where: { statut: 'REFUSE', ...(dateFilter && { dateDevis: dateFilter }) } }),
        // Commandes
        index_js_1.prisma.commande.count({ where: dateFilter ? { dateCommande: dateFilter } : undefined }),
        index_js_1.prisma.commande.count({ where: { statut: { in: ['EN_COURS', 'VALIDEE'] }, ...(dateFilter && { dateCommande: dateFilter }) } }),
        index_js_1.prisma.commande.count({ where: { statut: 'FACTUREE', ...(dateFilter && { dateCommande: dateFilter }) } }),
        // Factures
        index_js_1.prisma.facture.count({ where: dateFilter ? { dateFacture: dateFilter } : undefined }),
        index_js_1.prisma.facture.count({ where: { statut: 'EMISE', ...(dateFilter && { dateFacture: dateFilter }) } }),
        index_js_1.prisma.facture.count({ where: { statut: 'PAYEE', ...(dateFilter && { dateFacture: dateFilter }) } }),
        index_js_1.prisma.facture.count({ where: { statut: { in: ['IMPAYEE', 'PARTIELLEMENT_PAYEE'] }, ...(dateFilter && { dateFacture: dateFilter }) } }),
        // Montants (factures payées et partiellement payées)
        index_js_1.prisma.facture.aggregate({
            _sum: { totalTTC: true },
            where: {
                statut: { in: ['PAYEE', 'PARTIELLEMENT_PAYEE', 'EMISE'] },
                ...(dateFilter && { dateFacture: dateFilter }),
            },
        }),
        index_js_1.prisma.reglement.aggregate({
            _sum: { montant: true },
            where: dateFilter ? { dateReglement: dateFilter } : undefined,
        }),
        // Articles stock bas
        index_js_1.prisma.article.count({
            where: {
                actif: true,
                stockActuel: { lte: index_js_1.prisma.article.fields.stockMinimum },
            },
        }),
    ]);
    // Evolution mensuelle (12 derniers mois)
    const evolutionMensuelle = await getEvolutionMensuelle();
    // Top clients
    const topClients = await getTopClients(5);
    // Factures impayées urgentes
    const facturesUrgentes = await index_js_1.prisma.facture.findMany({
        where: {
            statut: { in: ['EMISE', 'IMPAYEE', 'PARTIELLEMENT_PAYEE'] },
            dateEcheance: { lte: new Date() },
        },
        include: {
            client: { select: { raisonSociale: true } },
        },
        orderBy: { dateEcheance: 'asc' },
        take: 10,
    });
    // Dernières activités
    const dernieresActivites = await getDernieresActivites();
    res.json({
        success: true,
        data: {
            compteurs: {
                clients: totalClients,
                fournisseurs: totalFournisseurs,
                articles: totalArticles,
                articlesLowStock,
            },
            devis: {
                total: totalDevis,
                brouillon: devisBrouillon,
                envoyes: devisEnvoyes,
                acceptes: devisAcceptes,
                refuses: devisRefuses,
                tauxConversion: totalDevis > 0 ? Math.round((devisAcceptes / totalDevis) * 100) : 0,
            },
            commandes: {
                total: totalCommandes,
                enCours: commandesEnCours,
                terminees: commandesTerminees,
            },
            factures: {
                total: totalFactures,
                emises: facturesEmises,
                payees: facturesPayees,
                impayees: facturesImpayees,
                urgentes: facturesUrgentes.length,
            },
            financier: {
                chiffreAffaires: chiffreAffaires._sum.totalTTC || 0,
                encaissements: encaissements._sum.montant || 0,
                creancesClients: Number(chiffreAffaires._sum.totalTTC || 0) - Number(encaissements._sum.montant || 0),
            },
            evolutionMensuelle,
            topClients,
            facturesUrgentes: facturesUrgentes.map((f) => ({
                id: f.id,
                numero: f.numero,
                client: f.client.raisonSociale,
                montant: f.totalTTC,
                solde: f.soldeRestant,
                echeance: f.dateEcheance,
                joursRetard: Math.floor((Date.now() - f.dateEcheance.getTime()) / (1000 * 60 * 60 * 24)),
            })),
            dernieresActivites,
        },
    });
};
exports.getDashboardStats = getDashboardStats;
async function getEvolutionMensuelle() {
    const mois = [];
    const today = new Date();
    for (let i = 11; i >= 0; i--) {
        const debut = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const fin = new Date(today.getFullYear(), today.getMonth() - i + 1, 0, 23, 59, 59);
        const [factures, reglements] = await Promise.all([
            index_js_1.prisma.facture.aggregate({
                _sum: { totalTTC: true },
                _count: true,
                where: {
                    dateFacture: { gte: debut, lte: fin },
                },
            }),
            index_js_1.prisma.reglement.aggregate({
                _sum: { montant: true },
                where: {
                    dateReglement: { gte: debut, lte: fin },
                },
            }),
        ]);
        mois.push({
            mois: debut.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
            facturation: Number(factures._sum.totalTTC || 0),
            encaissement: Number(reglements._sum.montant || 0),
            nombreFactures: factures._count,
        });
    }
    return mois;
}
async function getTopClients(limit) {
    const clients = await index_js_1.prisma.facture.groupBy({
        by: ['clientId'],
        _sum: { totalTTC: true },
        _count: true,
        where: {
            statut: { notIn: ['ANNULEE'] },
        },
        orderBy: {
            _sum: { totalTTC: 'desc' },
        },
        take: limit,
    });
    const clientsDetails = await Promise.all(clients.map(async (c) => {
        const client = await index_js_1.prisma.client.findUnique({
            where: { id: c.clientId },
            select: { id: true, raisonSociale: true },
        });
        return {
            id: c.clientId,
            nom: client?.raisonSociale || 'Inconnu',
            chiffreAffaires: Number(c._sum.totalTTC || 0),
            nombreFactures: c._count,
        };
    }));
    return clientsDetails;
}
async function getDernieresActivites() {
    const activites = [];
    // Derniers devis
    const devis = await index_js_1.prisma.devis.findMany({
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: { client: { select: { raisonSociale: true } } },
    });
    devis.forEach((d) => activites.push({
        type: 'devis',
        id: d.id,
        numero: d.numero,
        client: d.client.raisonSociale,
        montant: d.totalTTC,
        date: d.createdAt,
        statut: d.statut,
    }));
    // Dernières factures
    const factures = await index_js_1.prisma.facture.findMany({
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: { client: { select: { raisonSociale: true } } },
    });
    factures.forEach((f) => activites.push({
        type: 'facture',
        id: f.id,
        numero: f.numero,
        client: f.client.raisonSociale,
        montant: f.totalTTC,
        date: f.createdAt,
        statut: f.statut,
    }));
    // Derniers règlements
    const reglements = await index_js_1.prisma.reglement.findMany({
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: {
            facture: {
                include: { client: { select: { raisonSociale: true } } },
            },
        },
    });
    reglements.forEach((r) => activites.push({
        type: 'reglement',
        id: r.id,
        reference: r.reference,
        client: r.facture.client.raisonSociale,
        montant: r.montant,
        date: r.createdAt,
        mode: r.mode,
    }));
    // Trier par date
    activites.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return activites.slice(0, 10);
}
const getResumeFinancier = async (req, res) => {
    const annee = parseInt(req.query.annee) || new Date().getFullYear();
    const debutAnnee = new Date(annee, 0, 1);
    const finAnnee = new Date(annee, 11, 31, 23, 59, 59);
    const [totalFacture, totalPaye, facturesParMois] = await Promise.all([
        index_js_1.prisma.facture.aggregate({
            _sum: { totalTTC: true },
            where: {
                dateFacture: { gte: debutAnnee, lte: finAnnee },
                statut: { notIn: ['ANNULEE'] },
            },
        }),
        index_js_1.prisma.reglement.aggregate({
            _sum: { montant: true },
            where: {
                dateReglement: { gte: debutAnnee, lte: finAnnee },
            },
        }),
        index_js_1.prisma.$queryRaw `
      SELECT 
        MONTH(dateFacture) as mois,
        SUM(totalTTC) as montant
      FROM Facture
      WHERE dateFacture >= ${debutAnnee} AND dateFacture <= ${finAnnee}
        AND statut != 'ANNULEE'
      GROUP BY MONTH(dateFacture)
      ORDER BY mois
    `,
    ]);
    res.json({
        success: true,
        data: {
            annee,
            totalFacture: Number(totalFacture._sum.totalTTC || 0),
            totalPaye: Number(totalPaye._sum.montant || 0),
            soldeRestant: Number(totalFacture._sum.totalTTC || 0) - Number(totalPaye._sum.montant || 0),
            parMois: facturesParMois,
        },
    });
};
exports.getResumeFinancier = getResumeFinancier;
//# sourceMappingURL=dashboardController.js.map