import { Request, Response } from 'express';
import { prisma } from '../config/index.js';

export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
  const dateDebut = req.query.dateDebut ? new Date(req.query.dateDebut as string) : null;
  const dateFin = req.query.dateFin ? new Date(req.query.dateFin as string) : null;

  // Définir la période si spécifiée
  const dateFilter = dateDebut && dateFin ? {
    gte: dateDebut,
    lte: dateFin,
  } : undefined;

  // Récupérer toutes les stats en parallèle
  const [
    totalClients,
    totalFournisseurs,
    totalArticles,
    // Devis
    totalDevis,
    devisBrouillon,
    devisEnvoyes,
    devisAcceptes,
    devisRefuses,
    // Commandes
    totalCommandes,
    commandesEnCours,
    commandesTerminees,
    // Factures
    totalFactures,
    facturesEmises,
    facturesPayees,
    facturesImpayees,
    // Montants
    chiffreAffaires,
    encaissements,
    articlesLowStock,
  ] = await Promise.all([
    // Entités
    prisma.client.count({ where: { actif: true } }),
    prisma.fournisseur.count({ where: { actif: true } }),
    prisma.article.count({ where: { actif: true } }),
    
    // Devis
    prisma.devis.count({ where: dateFilter ? { dateDevis: dateFilter } : undefined }),
    prisma.devis.count({ where: { statut: 'BROUILLON', ...(dateFilter && { dateDevis: dateFilter }) } }),
    prisma.devis.count({ where: { statut: 'ENVOYE', ...(dateFilter && { dateDevis: dateFilter }) } }),
    prisma.devis.count({ where: { statut: 'ACCEPTE', ...(dateFilter && { dateDevis: dateFilter }) } }),
    prisma.devis.count({ where: { statut: 'REFUSE', ...(dateFilter && { dateDevis: dateFilter }) } }),
    
    // Commandes
    prisma.commande.count({ where: dateFilter ? { dateCommande: dateFilter } : undefined }),
    prisma.commande.count({ where: { statut: { in: ['EN_COURS', 'VALIDEE'] }, ...(dateFilter && { dateCommande: dateFilter }) } }),
    prisma.commande.count({ where: { statut: 'FACTUREE', ...(dateFilter && { dateCommande: dateFilter }) } }),
    
    // Factures
    prisma.facture.count({ where: dateFilter ? { dateFacture: dateFilter } : undefined }),
    prisma.facture.count({ where: { statut: 'EMISE', ...(dateFilter && { dateFacture: dateFilter }) } }),
    prisma.facture.count({ where: { statut: 'PAYEE', ...(dateFilter && { dateFacture: dateFilter }) } }),
    prisma.facture.count({ where: { statut: { in: ['IMPAYEE', 'PARTIELLEMENT_PAYEE'] }, ...(dateFilter && { dateFacture: dateFilter }) } }),
    
    // Montants (factures payées et partiellement payées)
    prisma.facture.aggregate({
      _sum: { totalTTC: true },
      where: {
        statut: { in: ['PAYEE', 'PARTIELLEMENT_PAYEE', 'EMISE'] },
        ...(dateFilter && { dateFacture: dateFilter }),
      },
    }),
    prisma.reglement.aggregate({
      _sum: { montant: true },
      where: dateFilter ? { dateReglement: dateFilter } : undefined,
    }),
    
    // Articles stock bas
    prisma.article.count({
      where: {
        actif: true,
        stockActuel: { lte: prisma.article.fields.stockMinimum },
      },
    }),
  ]);

  // Evolution mensuelle (12 derniers mois)
  const evolutionMensuelle = await getEvolutionMensuelle();

  // Top clients
  const topClients = await getTopClients(5);

  // Factures impayées urgentes
  const facturesUrgentes = await prisma.facture.findMany({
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

async function getEvolutionMensuelle(): Promise<any[]> {
  const mois: any[] = [];
  const today = new Date();

  for (let i = 11; i >= 0; i--) {
    const debut = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const fin = new Date(today.getFullYear(), today.getMonth() - i + 1, 0, 23, 59, 59);

    const [factures, reglements] = await Promise.all([
      prisma.facture.aggregate({
        _sum: { totalTTC: true },
        _count: true,
        where: {
          dateFacture: { gte: debut, lte: fin },
        },
      }),
      prisma.reglement.aggregate({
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

async function getTopClients(limit: number): Promise<any[]> {
  const clients = await prisma.facture.groupBy({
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

  const clientsDetails = await Promise.all(
    clients.map(async (c) => {
      const client = await prisma.client.findUnique({
        where: { id: c.clientId },
        select: { id: true, raisonSociale: true },
      });
      return {
        id: c.clientId,
        nom: client?.raisonSociale || 'Inconnu',
        chiffreAffaires: Number(c._sum.totalTTC || 0),
        nombreFactures: c._count,
      };
    })
  );

  return clientsDetails;
}

async function getDernieresActivites(): Promise<any[]> {
  const activites: any[] = [];

  // Derniers devis
  const devis = await prisma.devis.findMany({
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
  const factures = await prisma.facture.findMany({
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
  const reglements = await prisma.reglement.findMany({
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

export const getResumeFinancier = async (req: Request, res: Response): Promise<void> => {
  const annee = parseInt(req.query.annee as string) || new Date().getFullYear();

  const debutAnnee = new Date(annee, 0, 1);
  const finAnnee = new Date(annee, 11, 31, 23, 59, 59);

  const [totalFacture, totalPaye, facturesParMois] = await Promise.all([
    prisma.facture.aggregate({
      _sum: { totalTTC: true },
      where: {
        dateFacture: { gte: debutAnnee, lte: finAnnee },
        statut: { notIn: ['ANNULEE'] },
      },
    }),
    prisma.reglement.aggregate({
      _sum: { montant: true },
      where: {
        dateReglement: { gte: debutAnnee, lte: finAnnee },
      },
    }),
    prisma.$queryRaw`
      SELECT 
        MONTH(dateFacture) as mois,
        SUM(totalTTC) as montant
      FROM Facture
      WHERE dateFacture >= ${debutAnnee} AND dateFacture <= ${finAnnee}
        AND statut != 'ANNULEE'
      GROUP BY MONTH(dateFacture)
      ORDER BY mois
    ` as Promise<{ mois: number; montant: number }[]>,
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

/**
 * Récupère les créances clients (factures non soldées groupées par client)
 */
export const getCreancesClients = async (req: Request, res: Response): Promise<void> => {
  // Récupérer toutes les factures non soldées avec leur client
  const facturesNonSoldees = await prisma.facture.findMany({
    where: {
      soldeRestant: { gt: 0 },
      statut: { notIn: ['ANNULEE', 'PAYEE'] },
    },
    include: {
      client: true,
    },
    orderBy: { dateEcheance: 'asc' },
  });

  // Grouper par client
  const creancesParClient = new Map<string, {
    client: typeof facturesNonSoldees[0]['client'];
    factures: typeof facturesNonSoldees;
    totalDu: number;
  }>();

  facturesNonSoldees.forEach((facture) => {
    const existing = creancesParClient.get(facture.clientId);
    if (existing) {
      existing.factures.push(facture);
      existing.totalDu += Number(facture.soldeRestant);
    } else {
      creancesParClient.set(facture.clientId, {
        client: facture.client,
        factures: [facture],
        totalDu: Number(facture.soldeRestant),
      });
    }
  });

  // Calculer l'ancienneté des factures
  const aujourdhui = new Date();
  const creances = Array.from(creancesParClient.values()).map((item) => {
    const facturesAvecAnciennete = item.factures.map((f) => {
      const echeance = new Date(f.dateEcheance);
      const ancienneteJours = Math.max(0, Math.floor((aujourdhui.getTime() - echeance.getTime()) / (1000 * 60 * 60 * 24)));
      
      let ancienneteCategorie: 'courant' | '30j' | '60j' | '90j_plus' = 'courant';
      if (ancienneteJours > 90) ancienneteCategorie = '90j_plus';
      else if (ancienneteJours > 60) ancienneteCategorie = '60j';
      else if (ancienneteJours > 30) ancienneteCategorie = '30j';

      return {
        facture: f,
        soldeRestant: Number(f.soldeRestant),
        ancienneteJours,
        ancienneteCategorie,
      };
    });

    // Trier par ancienneté décroissante
    facturesAvecAnciennete.sort((a, b) => b.ancienneteJours - a.ancienneteJours);
    
    const ancienneteMax = facturesAvecAnciennete.length > 0 ? facturesAvecAnciennete[0].ancienneteJours : 0;
    let ancienneteCategorie: 'courant' | '30j' | '60j' | '90j_plus' = 'courant';
    if (ancienneteMax > 90) ancienneteCategorie = '90j_plus';
    else if (ancienneteMax > 60) ancienneteCategorie = '60j';
    else if (ancienneteMax > 30) ancienneteCategorie = '30j';

    return {
      client: item.client,
      factures: facturesAvecAnciennete,
      totalDu: item.totalDu,
      nbFactures: item.factures.length,
      ancienneteMax,
      ancienneteCategorie,
    };
  });

  // Trier par montant total dû décroissant
  creances.sort((a, b) => b.totalDu - a.totalDu);

  res.json({
    success: true,
    data: creances,
  });
};

/**
 * Récupère les statistiques des créances
 */
export const getCreancesStats = async (req: Request, res: Response): Promise<void> => {
  const aujourdhui = new Date();

  // Récupérer toutes les factures non soldées
  const facturesNonSoldees = await prisma.facture.findMany({
    where: {
      soldeRestant: { gt: 0 },
      statut: { notIn: ['ANNULEE', 'PAYEE'] },
    },
    select: {
      clientId: true,
      soldeRestant: true,
      dateEcheance: true,
    },
  });

  // Calculer les stats
  let totalCreances = 0;
  const clientsDebiteurs = new Set<string>();
  const parAnciennete = {
    courant: 0,
    '30j': 0,
    '60j': 0,
    '90j_plus': 0,
  };

  facturesNonSoldees.forEach((f) => {
    const solde = Number(f.soldeRestant);
    totalCreances += solde;
    clientsDebiteurs.add(f.clientId);

    const echeance = new Date(f.dateEcheance);
    const ancienneteJours = Math.max(0, Math.floor((aujourdhui.getTime() - echeance.getTime()) / (1000 * 60 * 60 * 24)));

    if (ancienneteJours > 90) parAnciennete['90j_plus'] += solde;
    else if (ancienneteJours > 60) parAnciennete['60j'] += solde;
    else if (ancienneteJours > 30) parAnciennete['30j'] += solde;
    else parAnciennete.courant += solde;
  });

  res.json({
    success: true,
    data: {
      totalCreances,
      nbClientsDebiteurs: clientsDebiteurs.size,
      nbFacturesImpayees: facturesNonSoldees.length,
      parAnciennete,
    },
  });
};

/**
 * Récupère les dettes fournisseurs (factures non payées groupées par fournisseur)
 */
export const getDettesFournisseurs = async (req: Request, res: Response): Promise<void> => {
  // Récupérer toutes les factures fournisseurs non entièrement payées
  const facturesNonSoldees = await prisma.factureFournisseur.findMany({
    where: {
      soldeRestant: { gt: 0 },
      statut: { notIn: ['PAYEE'] },
    },
    include: {
      fournisseur: true,
      reglementsFournisseur: {
        orderBy: { dateReglement: 'desc' },
      },
    },
    orderBy: { dateEcheance: 'asc' },
  });

  // Grouper par fournisseur
  const dettesParFournisseur = new Map<string, {
    fournisseur: typeof facturesNonSoldees[0]['fournisseur'];
    factures: typeof facturesNonSoldees;
    totalDu: number;
  }>();

  facturesNonSoldees.forEach((facture) => {
    const existing = dettesParFournisseur.get(facture.fournisseurId);
    if (existing) {
      existing.factures.push(facture);
      existing.totalDu += Number(facture.soldeRestant);
    } else {
      dettesParFournisseur.set(facture.fournisseurId, {
        fournisseur: facture.fournisseur,
        factures: [facture],
        totalDu: Number(facture.soldeRestant),
      });
    }
  });

  // Construire le résultat avec les paiements renommés
  const dettes = Array.from(dettesParFournisseur.values()).map((item) => ({
    fournisseur: item.fournisseur,
    factures: item.factures.map((f) => ({
      id: f.id,
      numero: f.numero,
      fournisseurId: f.fournisseurId,
      fournisseur: f.fournisseur,
      dateFacture: f.dateFacture,
      dateEcheance: f.dateEcheance,
      statut: f.statut,
      totalHT: f.totalHT,
      totalTVA: f.totalTVA,
      totalTTC: f.totalTTC,
      soldeRestant: f.soldeRestant,
      notes: f.notes,
      paiements: f.reglementsFournisseur.map((r) => ({
        id: r.id,
        factureFournisseurId: r.factureFournisseurId,
        montant: r.montant,
        dateReglement: r.dateReglement,
        mode: r.mode,
        reference: r.reference,
        notes: r.notes,
      })),
    })),
    totalDu: item.totalDu,
    nbFactures: item.factures.length,
  }));

  // Trier par montant total dû décroissant
  dettes.sort((a, b) => b.totalDu - a.totalDu);

  res.json({
    success: true,
    data: dettes,
  });
};

/**
 * Récupère les statistiques des dettes fournisseurs
 */
export const getDettesStats = async (req: Request, res: Response): Promise<void> => {
  // Récupérer toutes les factures fournisseurs non soldées
  const facturesNonSoldees = await prisma.factureFournisseur.findMany({
    where: {
      soldeRestant: { gt: 0 },
      statut: { notIn: ['PAYEE'] },
    },
    select: {
      fournisseurId: true,
      soldeRestant: true,
    },
  });

  // Calculer les stats
  let totalDettes = 0;
  const fournisseursCreanciers = new Set<string>();

  facturesNonSoldees.forEach((f) => {
    totalDettes += Number(f.soldeRestant);
    fournisseursCreanciers.add(f.fournisseurId);
  });

  res.json({
    success: true,
    data: {
      totalDettes,
      nbFournisseursCreanciers: fournisseursCreanciers.size,
      nbFacturesAPayer: facturesNonSoldees.length,
    },
  });
};
