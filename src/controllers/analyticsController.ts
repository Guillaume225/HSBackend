/**
 * Controller Analytics - Module Analyses Intelligentes
 * HEAVEN-SERVICES PRO
 */

import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { Decimal } from '@prisma/client/runtime/library';

// Helpers
const toNumber = (val: Decimal | number | null): number => {
  if (val === null) return 0;
  if (typeof val === 'number') return val;
  return val.toNumber();
};

const daysBetween = (date1: Date, date2: Date): number => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const getMonthBounds = (date: Date): { dateDebut: Date; dateFin: Date } => {
  const dateDebut = new Date(date.getFullYear(), date.getMonth(), 1);
  const dateFin = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
  return { dateDebut, dateFin };
};

// ==================== DASHBOARD GLOBAL ====================

export const getDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    const { dateDebut, dateFin } = getMonthBounds(now);
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const { dateDebut: prevDebut, dateFin: prevFin } = getMonthBounds(previousMonth);

    // Requêtes parallèles pour les KPIs
    const [
      // CA mois en cours
      caCurrentMonth,
      caPreviousMonth,
      
      // Devis
      devisTotal,
      devisAcceptes,
      devisPrevTotal,
      devisPrevAcceptes,
      
      // Livraisons
      commandesLivrees,
      totalCommandes,
      
      // Encaissements
      facturesEmises,
      reglementsReceived,
    ] = await Promise.all([
      // CA
      prisma.facture.aggregate({
        _sum: { totalTTC: true },
        where: { dateFacture: { gte: dateDebut, lte: dateFin }, statut: { not: 'ANNULEE' } },
      }),
      prisma.facture.aggregate({
        _sum: { totalTTC: true },
        where: { dateFacture: { gte: prevDebut, lte: prevFin }, statut: { not: 'ANNULEE' } },
      }),
      
      // Conversion devis
      prisma.devis.count({ where: { dateDevis: { gte: dateDebut, lte: dateFin } } }),
      prisma.devis.count({ where: { dateDevis: { gte: dateDebut, lte: dateFin }, statut: { in: ['ACCEPTE', 'TRANSFORME'] } } }),
      prisma.devis.count({ where: { dateDevis: { gte: prevDebut, lte: prevFin } } }),
      prisma.devis.count({ where: { dateDevis: { gte: prevDebut, lte: prevFin }, statut: { in: ['ACCEPTE', 'TRANSFORME'] } } }),
      
      // Livraisons
      prisma.commande.count({ where: { dateCommande: { gte: dateDebut, lte: dateFin }, statut: { in: ['LIVREE', 'FACTUREE'] } } }),
      prisma.commande.count({ where: { dateCommande: { gte: dateDebut, lte: dateFin } } }),
      
      // Encaissements
      prisma.facture.aggregate({
        _sum: { totalTTC: true },
        where: { dateFacture: { gte: dateDebut, lte: dateFin } },
      }),
      prisma.reglement.aggregate({
        _sum: { montant: true },
        where: { dateReglement: { gte: dateDebut, lte: dateFin } },
      }),
    ]);

    const caCurrent = toNumber(caCurrentMonth._sum.totalTTC);
    const caPrev = toNumber(caPreviousMonth._sum.totalTTC);
    const caEvolution = caPrev > 0 ? ((caCurrent - caPrev) / caPrev) * 100 : 0;

    const tauxConversionCurrent = devisTotal > 0 ? (devisAcceptes / devisTotal) * 100 : 0;
    const tauxConversionPrev = devisPrevTotal > 0 ? (devisPrevAcceptes / devisPrevTotal) * 100 : 0;

    const tauxLivraison = totalCommandes > 0 ? (commandesLivrees / totalCommandes) * 100 : 0;

    const totalFacture = toNumber(facturesEmises._sum.totalTTC);
    const totalRegle = toNumber(reglementsReceived._sum.montant);
    const tauxEncaissement = totalFacture > 0 ? (totalRegle / totalFacture) * 100 : 0;

    res.json({
      chiffreAffaires: {
        montant: caCurrent,
        trend: {
          value: caCurrent,
          previousValue: caPrev,
          change: caCurrent - caPrev,
          changePercent: caEvolution,
          trend: caEvolution > 0 ? 'up' : caEvolution < 0 ? 'down' : 'stable',
        },
        objectif: 160000000, // TODO: récupérer depuis les paramètres
        progressionObjectif: (caCurrent / 160000000) * 100,
      },
      tauxConversion: {
        taux: tauxConversionCurrent,
        trend: {
          changePercent: tauxConversionCurrent - tauxConversionPrev,
        },
        valeurPerdue: 0, // TODO: calculer
      },
      tauxLivraison: {
        taux: tauxLivraison,
        delaiMoyen: 5, // TODO: calculer
        trend: { changePercent: 0 },
      },
      tauxEncaissement: {
        taux: tauxEncaissement,
        dso: 42, // TODO: calculer
        trend: { changePercent: 0 },
      },
    });
  } catch (error) {
    console.error('Erreur getDashboard analytics:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération du dashboard' });
  }
};

// ==================== ANALYSE COMMERCIALE ====================

export const getAnalyseCommerciale = async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    
    // Évolution CA sur 12 mois
    const evolutionCA: { mois: string; ca: number; caAnneeN1: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const { dateDebut, dateFin } = getMonthBounds(month);
      
      const ca = await prisma.facture.aggregate({
        _sum: { totalTTC: true },
        where: { dateFacture: { gte: dateDebut, lte: dateFin }, statut: { not: 'ANNULEE' } },
      });
      
      // CA année précédente
      const prevYear = new Date(month.getFullYear() - 1, month.getMonth(), 1);
      const { dateDebut: prevDebut, dateFin: prevFin } = getMonthBounds(prevYear);
      const caAnneePrecedente = await prisma.facture.aggregate({
        _sum: { totalTTC: true },
        where: { dateFacture: { gte: prevDebut, lte: prevFin }, statut: { not: 'ANNULEE' } },
      });
      
      evolutionCA.push({
        mois: month.toLocaleString('fr-FR', { month: 'short' }),
        ca: toNumber(ca._sum.totalTTC),
        caAnneeN1: toNumber(caAnneePrecedente._sum.totalTTC),
      });
    }

    // Entonnoir de conversion
    const [devisCrees, devisEnvoyes, devisAcceptes, commandes, commandesLivrees, factures, facturesPayees] = await Promise.all([
      prisma.devis.count(),
      prisma.devis.count({ where: { statut: { in: ['ENVOYE', 'ACCEPTE', 'REFUSE', 'TRANSFORME'] } } }),
      prisma.devis.count({ where: { statut: { in: ['ACCEPTE', 'TRANSFORME'] } } }),
      prisma.commande.count(),
      prisma.commande.count({ where: { statut: { in: ['LIVREE', 'FACTUREE'] } } }),
      prisma.facture.count(),
      prisma.facture.count({ where: { statut: 'PAYEE' } }),
    ]);

    const funnel = [
      { name: 'Devis créés', value: devisCrees, percentage: 100, dropoff: 0 },
      { name: 'Devis envoyés', value: devisEnvoyes, percentage: devisCrees > 0 ? (devisEnvoyes / devisCrees) * 100 : 0, dropoff: devisCrees - devisEnvoyes },
      { name: 'Devis acceptés', value: devisAcceptes, percentage: devisCrees > 0 ? (devisAcceptes / devisCrees) * 100 : 0, dropoff: devisEnvoyes - devisAcceptes },
      { name: 'Commandes', value: commandes, percentage: devisCrees > 0 ? (commandes / devisCrees) * 100 : 0, dropoff: devisAcceptes - commandes },
      { name: 'Livrées', value: commandesLivrees, percentage: devisCrees > 0 ? (commandesLivrees / devisCrees) * 100 : 0, dropoff: commandes - commandesLivrees },
      { name: 'Facturées', value: factures, percentage: devisCrees > 0 ? (factures / devisCrees) * 100 : 0, dropoff: commandesLivrees - factures },
      { name: 'Payées', value: facturesPayees, percentage: devisCrees > 0 ? (facturesPayees / devisCrees) * 100 : 0, dropoff: factures - facturesPayees },
    ];

    // CA par catégorie
    const caParCategorie = await prisma.$queryRaw`
      SELECT 
        a.categorie,
        SUM(lf.montantTTC) as montant
      FROM lignes_facture lf
      JOIN articles a ON lf.articleId = a.id
      JOIN factures f ON lf.factureId = f.id
      WHERE f.statut != 'ANNULEE'
      GROUP BY a.categorie
      ORDER BY montant DESC
    ` as { categorie: string; montant: number }[];

    // Top articles
    const topArticles = await prisma.$queryRaw`
      SELECT 
        a.id as articleId,
        a.designation,
        a.categorie,
        SUM(lf.quantite) as quantiteVendue,
        SUM(lf.montantTTC) as montantTotal
      FROM lignes_facture lf
      JOIN articles a ON lf.articleId = a.id
      JOIN factures f ON lf.factureId = f.id
      WHERE f.statut != 'ANNULEE'
      GROUP BY a.id, a.designation, a.categorie
      ORDER BY montantTotal DESC
      OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY
    ` as any[];

    // Heatmap (simplifié)
    const heatmap: { date: string; count: number; level: number }[] = [];
    for (let i = 365; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      const count = Math.floor(Math.random() * 10); // TODO: remplacer par vraies données
      heatmap.push({
        date: dateStr,
        count,
        level: count > 7 ? 4 : count > 5 ? 3 : count > 3 ? 2 : count > 0 ? 1 : 0,
      });
    }

    res.json({
      kpis: null, // Récupéré séparément via getDashboard
      evolutionCA,
      funnel,
      caParCategorie: caParCategorie.map((c: any, idx: number) => ({
        categorie: c.categorie || 'Non catégorisé',
        montant: toNumber(c.montant),
        pourcentage: 0, // TODO: calculer
        evolution: 0,
      })),
      topArticles: topArticles.map((a: any) => ({
        articleId: a.articleId,
        designation: a.designation,
        categorie: a.categorie,
        quantiteVendue: toNumber(a.quantiteVendue),
        montantTotal: toNumber(a.montantTotal),
      })),
      heatmap,
      previsions: [], // TODO: implémenter
    });
  } catch (error) {
    console.error('Erreur getAnalyseCommerciale:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des données commerciales' });
  }
};

// ==================== ANALYSE FINANCIERE ====================

export const getAnalyseFinanciere = async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    
    // Trésorerie (encaissements - décaissements)
    const [totalEncaissements, totalDecaissements] = await Promise.all([
      prisma.reglement.aggregate({ _sum: { montant: true } }),
      prisma.reglementFournisseur.aggregate({ _sum: { montant: true } }),
    ]);

    const tresorerie = toNumber(totalEncaissements._sum.montant) - toNumber(totalDecaissements._sum.montant);

    // Créances totales
    const creances = await prisma.facture.aggregate({
      _sum: { soldeRestant: true },
      where: { statut: { in: ['EMISE', 'IMPAYEE', 'PARTIELLEMENT_PAYEE'] } },
    });
    const totalCreances = toNumber(creances._sum.soldeRestant);

    // CA moyen mensuel (12 derniers mois)
    const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);
    const caMoyen = await prisma.facture.aggregate({
      _avg: { totalTTC: true },
      where: { dateFacture: { gte: yearAgo } },
    });
    const caMoyenMensuel = toNumber(caMoyen._avg.totalTTC) / 12;

    // Ratio créances / CA
    const ratioCreancesCA = caMoyenMensuel > 0 ? totalCreances / caMoyenMensuel : 0;

    // DSO global
    const dsoGlobal = caMoyenMensuel > 0 ? Math.round((totalCreances / caMoyenMensuel) * 30) : 0;

    // Vieillissement des créances (Aging)
    const facturesImpayees = await prisma.facture.findMany({
      where: { statut: { in: ['EMISE', 'IMPAYEE', 'PARTIELLEMENT_PAYEE'] }, soldeRestant: { gt: 0 } },
      select: { dateEcheance: true, soldeRestant: true },
    });

    const aging = [
      { label: '0-30 jours', range: '0-30', amount: 0, count: 0, color: '#10b981' },
      { label: '31-60 jours', range: '31-60', amount: 0, count: 0, color: '#f59e0b' },
      { label: '61-90 jours', range: '61-90', amount: 0, count: 0, color: '#f97316' },
      { label: '+90 jours', range: '90+', amount: 0, count: 0, color: '#ef4444' },
    ];

    facturesImpayees.forEach(f => {
      const daysOld = daysBetween(f.dateEcheance, now);
      const solde = toNumber(f.soldeRestant);
      
      if (daysOld <= 30) {
        aging[0].amount += solde;
        aging[0].count++;
      } else if (daysOld <= 60) {
        aging[1].amount += solde;
        aging[1].count++;
      } else if (daysOld <= 90) {
        aging[2].amount += solde;
        aging[2].count++;
      } else {
        aging[3].amount += solde;
        aging[3].count++;
      }
    });

    // Cash flow (6 derniers mois)
    const cashFlow: { mois: string; entrees: number; sorties: number; solde: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const { dateDebut, dateFin } = getMonthBounds(month);
      
      const [entrees, sorties] = await Promise.all([
        prisma.reglement.aggregate({
          _sum: { montant: true },
          where: { dateReglement: { gte: dateDebut, lte: dateFin } },
        }),
        prisma.reglementFournisseur.aggregate({
          _sum: { montant: true },
          where: { dateReglement: { gte: dateDebut, lte: dateFin } },
        }),
      ]);

      cashFlow.push({
        mois: month.toLocaleString('fr-FR', { month: 'short' }),
        entrees: toNumber(entrees._sum.montant),
        sorties: toNumber(sorties._sum.montant),
        solde: toNumber(entrees._sum.montant) - toNumber(sorties._sum.montant),
      });
    }

    // Score de santé
    const tauxEncaissement = totalCreances > 0 ? 100 - (totalCreances / (totalCreances + toNumber(totalEncaissements._sum.montant)) * 100) : 100;
    const dsoScore = Math.max(0, 100 - (dsoGlobal / 90) * 100);
    const ratioScore = Math.max(0, 100 - (ratioCreancesCA * 50));
    const tresoScore = tresorerie > 0 ? 100 : 0;
    
    const scoreSante = Math.round(
      tauxEncaissement * 0.25 +
      dsoScore * 0.25 +
      ratioScore * 0.25 +
      tresoScore * 0.25
    );

    res.json({
      tresorerie: {
        solde: tresorerie,
        trend: { changePercent: 0 },
        projection30j: tresorerie,
        projection60j: tresorerie,
        projection90j: tresorerie,
      },
      ratioCreancesCA,
      dso: {
        global: dsoGlobal,
        parClient: [],
        trend: { changePercent: 0 },
      },
      dpo: {
        global: 35,
        trend: { changePercent: 0 },
      },
      aging,
      scoreSante: {
        score: scoreSante,
        details: {
          encaissement: Math.round(tauxEncaissement),
          dso: Math.round(dsoScore),
          ratioCreances: Math.round(ratioScore),
          tresorerie: tresoScore,
        },
      },
      cashFlow,
      projectionTresorerie: [],
    });
  } catch (error) {
    console.error('Erreur getAnalyseFinanciere:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des données financières' });
  }
};

// ==================== ANALYSE CLIENTS ====================

export const getAnalyseClients = async (req: Request, res: Response): Promise<void> => {
  try {
    const limite = parseInt(req.query.limite as string) || 10;

    // Récupérer tous les clients avec leurs factures
    const clients = await prisma.client.findMany({
      where: { actif: true },
      include: {
        factures: {
          select: { totalTTC: true, soldeRestant: true, dateFacture: true },
        },
        commandes: {
          select: { dateCommande: true, totalTTC: true },
        },
      },
    });

    // Calculer le CA par client
    const clientsAvecCA = clients.map(client => {
      const caTotal = client.factures.reduce((sum, f) => sum + toNumber(f.totalTTC), 0);
      const nbCommandes = client.commandes.length;
      
      // DSO client
      const soldeRestant = client.factures.reduce((sum, f) => sum + toNumber(f.soldeRestant), 0);
      const caMensuel = caTotal / 12;
      const dso = caMensuel > 0 ? Math.round((soldeRestant / caMensuel) * 30) : 0;
      
      // Score simplifié
      const volumeScore = Math.min(100, (caTotal / 10000000) * 100);
      const frequenceScore = Math.min(100, (nbCommandes / 12) * 100);
      const score = Math.round((volumeScore + frequenceScore) / 2);
      
      // Classe
      let classe = 'Basique';
      if (score >= 80) classe = 'Premium';
      else if (score >= 50) classe = 'Standard';
      
      return {
        id: client.id,
        raisonSociale: client.raisonSociale,
        commandes: client.commandes,
        factures: client.factures,
        caTotal,
        caMois: caTotal / 12,
        nbCommandes,
        dso,
        score,
        classe,
      };
    });

    // Trier par CA total
    clientsAvecCA.sort((a, b) => b.caTotal - a.caTotal);

    // Top clients
    const topClients = clientsAvecCA.slice(0, limite).map((c, idx) => ({
      rang: idx + 1,
      client: { id: c.id, raisonSociale: c.raisonSociale },
      caTotal: c.caTotal,
      caMois: c.caMois,
      nbCommandes: c.nbCommandes,
      dso: c.dso,
      score: c.score,
      classe: c.classe,
      sparkline: [],
    }));

    // Analyse ABC
    const totalCA = clientsAvecCA.reduce((sum, c) => sum + c.caTotal, 0);
    let cumulCA = 0;
    const classeA: any[] = [];
    const classeB: any[] = [];
    const classeC: any[] = [];

    clientsAvecCA.forEach(client => {
      const pourcentageCumul = (cumulCA / totalCA) * 100;
      if (pourcentageCumul < 80) {
        classeA.push(client);
      } else if (pourcentageCumul < 95) {
        classeB.push(client);
      } else {
        classeC.push(client);
      }
      cumulCA += client.caTotal;
    });

    const abc = [
      { classe: 'A', clients: classeA.length, pourcentageClients: (classeA.length / clients.length) * 100, pourcentageCA: 80, totalCA: classeA.reduce((s, c) => s + c.caTotal, 0), color: '#10b981' },
      { classe: 'B', clients: classeB.length, pourcentageClients: (classeB.length / clients.length) * 100, pourcentageCA: 15, totalCA: classeB.reduce((s, c) => s + c.caTotal, 0), color: '#f59e0b' },
      { classe: 'C', clients: classeC.length, pourcentageClients: (classeC.length / clients.length) * 100, pourcentageCA: 5, totalCA: classeC.reduce((s, c) => s + c.caTotal, 0), color: '#6b7280' },
    ];

    // Lifecycle
    const now = new Date();
    const threeMonthsAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    const twelveMonthsAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

    const lifecycle = [
      { segment: 'Nouveau', count: 0, percentage: 0, color: '#22c55e' },
      { segment: 'Actif', count: 0, percentage: 0, color: '#10b981' },
      { segment: 'En déclin', count: 0, percentage: 0, color: '#f59e0b' },
      { segment: 'Inactif', count: 0, percentage: 0, color: '#f97316' },
      { segment: 'Perdu', count: 0, percentage: 0, color: '#ef4444' },
    ];

    clientsAvecCA.forEach(client => {
      const derniereCommande = client.commandes.length > 0
        ? new Date(Math.max(...client.commandes.map(c => new Date(c.dateCommande).getTime())))
        : null;
      const premiereCommande = client.commandes.length > 0
        ? new Date(Math.min(...client.commandes.map(c => new Date(c.dateCommande).getTime())))
        : null;

      if (premiereCommande && premiereCommande >= threeMonthsAgo) {
        lifecycle[0].count++;
      } else if (derniereCommande && derniereCommande >= threeMonthsAgo) {
        lifecycle[1].count++;
      } else if (derniereCommande && derniereCommande >= sixMonthsAgo) {
        lifecycle[2].count++;
      } else if (derniereCommande && derniereCommande >= twelveMonthsAgo) {
        lifecycle[3].count++;
      } else {
        lifecycle[4].count++;
      }
    });

    lifecycle.forEach(l => {
      l.percentage = clients.length > 0 ? (l.count / clients.length) * 100 : 0;
    });

    res.json({
      scoring: [],
      abc,
      rfm: [],
      lifecycle,
      topClients,
    });
  } catch (error) {
    console.error('Erreur getAnalyseClients:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des données clients' });
  }
};

// ==================== ANALYSE PREDICTIVE ====================

export const getAnalysePredictive = async (req: Request, res: Response): Promise<void> => {
  try {
    const horizon = parseInt(req.query.horizon as string) || 90;
    const now = new Date();

    // Historique CA 12 derniers mois pour prévision
    const historique: number[] = [];
    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const { dateDebut, dateFin } = getMonthBounds(month);
      
      const ca = await prisma.facture.aggregate({
        _sum: { totalTTC: true },
        where: { dateFacture: { gte: dateDebut, lte: dateFin }, statut: { not: 'ANNULEE' } },
      });
      historique.push(toNumber(ca._sum.totalTTC));
    }

    // Régression linéaire simple
    const n = historique.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += historique[i];
      sumXY += i * historique[i];
      sumXX += i * i;
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Prévisions
    const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const previsions: any[] = [];
    
    // Ajouter historique
    for (let i = Math.max(0, 12 - 3); i < 12; i++) {
      const month = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
      previsions.push({
        mois: `${monthNames[month.getMonth()]} ${month.getFullYear()}`,
        historique: historique[i],
      });
    }

    // Ajouter prévisions
    for (let i = 1; i <= 3; i++) {
      const futureMonth = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const monthKey = `${monthNames[futureMonth.getMonth()]} ${futureMonth.getFullYear()}`;
      const baseValue = Math.max(0, intercept + slope * (n + i - 1));
      
      previsions.push({
        mois: monthKey,
        optimiste: Math.round(baseValue * 1.2),
        realiste: Math.round(baseValue),
        pessimiste: Math.round(baseValue * 0.8),
      });
    }

    // Clients à risque (simplifié)
    const clientsRisque = await prisma.client.findMany({
      where: { actif: true },
      include: {
        factures: {
          where: { statut: { in: ['EMISE', 'IMPAYEE', 'PARTIELLEMENT_PAYEE'] } },
          select: { soldeRestant: true, dateEcheance: true },
        },
        commandes: {
          orderBy: { dateCommande: 'desc' },
          take: 1,
        },
      },
      take: 5,
    });

    const risquesClients = clientsRisque
      .filter(c => {
        const soldeRestant = c.factures.reduce((sum, f) => sum + toNumber(f.soldeRestant), 0);
        const derniereCommande = c.commandes[0]?.dateCommande;
        const joursDepuisCommande = derniereCommande ? daysBetween(new Date(derniereCommande), now) : 999;
        return soldeRestant > 0 || joursDepuisCommande > 60;
      })
      .map(c => ({
        client: { raisonSociale: c.raisonSociale },
        scoreRisque: 'moyen' as const,
        facteurs: ['Créances en cours'],
        recommandations: ['Surveiller le client'],
      }));

    res.json({
      previsionsCA: previsions,
      risquesClients,
      previsionTresorerie: [],
      objectifsSuggeres: {
        caMensuel: Math.round(historique[historique.length - 1] * 1.1),
        tauxConversion: 65,
        dsoMaximum: 35,
        croissanceClients: 10,
      },
    });
  } catch (error) {
    console.error('Erreur getAnalysePredictive:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des prévisions' });
  }
};

// ==================== ALERTES ====================

export const getAlertes = async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    const alertes: any[] = [];

    // Factures impayées > 90 jours (critiques)
    const facturesCritiques = await prisma.facture.findMany({
      where: {
        statut: { in: ['EMISE', 'IMPAYEE', 'PARTIELLEMENT_PAYEE'] },
        soldeRestant: { gt: 0 },
        dateEcheance: { lt: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) },
      },
      include: { client: { select: { raisonSociale: true } } },
    });

    facturesCritiques.forEach(f => {
      const retard = daysBetween(f.dateEcheance, now);
      alertes.push({
        id: `fac-${f.id}`,
        type: 'critique',
        categorie: 'paiement',
        titre: 'Facture critique',
        message: `Facture ${f.numero} de ${f.client?.raisonSociale}: ${toNumber(f.soldeRestant).toLocaleString('fr-FR')} FCFA impayée depuis ${retard} jours.`,
        actionRecommandee: 'Contacter le client immédiatement et envisager une action de recouvrement.',
        lienAction: `/factures/${f.id}`,
        dateCreation: now,
        lue: false,
        traitee: false,
        montant: toNumber(f.soldeRestant),
      });
    });

    // Devis sans réponse > 15 jours
    const fifteenDaysAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    const devisSansReponse = await prisma.devis.count({
      where: {
        statut: 'ENVOYE',
        dateDevis: { lt: fifteenDaysAgo },
      },
    });

    if (devisSansReponse > 0) {
      alertes.push({
        id: 'devis-relance',
        type: 'important',
        categorie: 'devis',
        titre: 'Devis en attente',
        message: `${devisSansReponse} devis en attente de réponse depuis plus de 15 jours.`,
        actionRecommandee: 'Relancer les clients concernés.',
        lienAction: '/devis?statut=ENVOYE',
        dateCreation: now,
        lue: false,
        traitee: false,
      });
    }

    // Factures arrivant à échéance dans 7 jours
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const facturesEcheance = await prisma.facture.findMany({
      where: {
        statut: { in: ['EMISE', 'IMPAYEE', 'PARTIELLEMENT_PAYEE'] },
        soldeRestant: { gt: 0 },
        dateEcheance: { gt: now, lte: in7Days },
      },
    });

    if (facturesEcheance.length > 0) {
      const totalMontant = facturesEcheance.reduce((s, f) => s + toNumber(f.soldeRestant), 0);
      alertes.push({
        id: 'echeances-7j',
        type: 'info',
        categorie: 'paiement',
        titre: 'Échéances proches',
        message: `${facturesEcheance.length} factures (${totalMontant.toLocaleString('fr-FR')} FCFA) arrivent à échéance dans les 7 jours.`,
        actionRecommandee: 'Préparer les relances préventives.',
        lienAction: '/factures',
        dateCreation: now,
        lue: false,
        traitee: false,
        montant: totalMontant,
      });
    }

    res.json(alertes);
  } catch (error) {
    console.error('Erreur getAlertes:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des alertes' });
  }
};

// ==================== RAPPORTS ====================

export const genererRapport = async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, periode, format } = req.body;

    // TODO: Implémenter la génération de rapports PDF/Excel
    res.json({
      success: true,
      message: `Rapport ${type} en format ${format} généré`,
    });
  } catch (error) {
    console.error('Erreur genererRapport:', error);
    res.status(500).json({ error: 'Erreur lors de la génération du rapport' });
  }
};

// ==================== EXPORT ====================

export const exportData = async (req: Request, res: Response): Promise<void> => {
  try {
    const { section, format } = req.query;

    // TODO: Implémenter l'export de données
    res.json({
      success: true,
      message: `Export ${section} en format ${format}`,
    });
  } catch (error) {
    console.error('Erreur exportData:', error);
    res.status(500).json({ error: 'Erreur lors de l\'export' });
  }
};
