import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError } from '../middlewares/index.js';
import { generateDocumentNumber, PaginationQuery } from '../utils/index.js';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * Récupère toutes les factures fournisseur avec pagination et filtres
 */
export const getFacturesFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;
  const fournisseurId = req.query.fournisseurId as string | undefined;
  const statut = req.query.statut as string | undefined;

  const skip = (page - 1) * limit;

  const where: any = {};

  if (search) {
    where.OR = [
      { numero: { contains: search } },
      { fournisseur: { raisonSociale: { contains: search } } },
    ];
  }

  if (fournisseurId) {
    where.fournisseurId = fournisseurId;
  }

  if (statut) {
    where.statut = statut;
  }

  const [factures, total] = await Promise.all([
    prisma.factureFournisseur.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'dateFacture']: sortOrder || 'desc' },
      include: {
        fournisseur: {
          select: {
            id: true,
            code: true,
            raisonSociale: true,
          },
        },
        _count: {
          select: { reglementsFournisseur: true },
        },
      },
    }),
    prisma.factureFournisseur.count({ where }),
  ]);

  // Calculer montantPaye pour chaque facture (totalTTC - soldeRestant)
  const facturesWithMontantPaye = factures.map(facture => ({
    ...facture,
    montantPaye: new Decimal(facture.totalTTC).minus(facture.soldeRestant).toNumber(),
  }));

  res.json({
    success: true,
    data: facturesWithMontantPaye,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

/**
 * Récupère une facture fournisseur par son ID
 */
export const getFactureFournisseurById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const facture = await prisma.factureFournisseur.findUnique({
    where: { id },
    include: {
      fournisseur: true,
      lignes: {
        include: {
          article: true,
        },
        orderBy: { createdAt: 'asc' },
      },
      reglementsFournisseur: {
        orderBy: { dateReglement: 'desc' },
      },
    },
  });

  if (!facture) {
    throw new NotFoundError('Facture fournisseur');
  }

  res.json({
    success: true,
    data: facture,
  });
};

/**
 * Crée une nouvelle facture fournisseur
 */
export const createFactureFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { fournisseurId, dateFacture, dateEcheance, totalHT, totalTVA, totalTTC, notes, lignes } = req.body;

  // Vérifier que le fournisseur existe
  const fournisseur = await prisma.fournisseur.findUnique({ where: { id: fournisseurId } });
  if (!fournisseur) {
    throw new NotFoundError('Fournisseur');
  }

  // Générer le numéro de facture
  const numero = await generateDocumentNumber('factureFournisseur');

  // Calculer les totaux à partir des lignes si fournies
  let calculatedTotalHT = new Decimal(totalHT || 0);
  let calculatedTotalTVA = new Decimal(totalTVA || 0);
  let calculatedTotalTTC = new Decimal(totalTTC || 0);

  if (lignes && Array.isArray(lignes) && lignes.length > 0) {
    calculatedTotalHT = new Decimal(0);
    calculatedTotalTVA = new Decimal(0);
    calculatedTotalTTC = new Decimal(0);

    for (const ligne of lignes) {
      calculatedTotalHT = calculatedTotalHT.plus(new Decimal(ligne.montantHT || 0));
      calculatedTotalTVA = calculatedTotalTVA.plus(new Decimal(ligne.montantTVA || 0));
      calculatedTotalTTC = calculatedTotalTTC.plus(new Decimal(ligne.montantTTC || 0));
    }
  }

  const facture = await prisma.factureFournisseur.create({
    data: {
      numero,
      fournisseurId,
      dateFacture: dateFacture ? new Date(dateFacture) : new Date(),
      dateEcheance: new Date(dateEcheance),
      totalHT: calculatedTotalHT,
      totalTVA: calculatedTotalTVA,
      totalTTC: calculatedTotalTTC,
      soldeRestant: calculatedTotalTTC,
      statut: 'A_PAYER',
      notes,
      // Créer les lignes si fournies
      ...(lignes && lignes.length > 0 && {
        lignes: {
          create: lignes.map((ligne: any) => ({
            articleId: ligne.articleId || null,
            designation: ligne.designation,
            quantite: new Decimal(ligne.quantite),
            unite: ligne.unite || 'unité',
            prixUnitaireHT: new Decimal(ligne.prixUnitaireHT),
            tauxTVA: new Decimal(ligne.tauxTVA || 19.25),
            montantHT: new Decimal(ligne.montantHT),
            montantTVA: new Decimal(ligne.montantTVA),
            montantTTC: new Decimal(ligne.montantTTC),
          })),
        },
      }),
    },
    include: {
      fournisseur: true,
      lignes: {
        include: {
          article: true,
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    data: facture,
    message: 'Facture fournisseur créée avec succès',
  });
};

/**
 * Met à jour une facture fournisseur
 */
export const updateFactureFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { dateFacture, dateEcheance, totalHT, totalTVA, totalTTC, notes, statut } = req.body;

  // Vérifier que la facture existe
  const existingFacture = await prisma.factureFournisseur.findUnique({ where: { id } });
  if (!existingFacture) {
    throw new NotFoundError('Facture fournisseur');
  }

  // Calculer le nouveau solde restant si le montant TTC change
  let soldeRestant = existingFacture.soldeRestant;
  if (totalTTC !== undefined) {
    const montantPaye = existingFacture.totalTTC.minus(existingFacture.soldeRestant);
    soldeRestant = new Decimal(totalTTC).minus(montantPaye);
    if (soldeRestant.isNegative()) {
      soldeRestant = new Decimal(0);
    }
  }

  const facture = await prisma.factureFournisseur.update({
    where: { id },
    data: {
      ...(dateFacture && { dateFacture: new Date(dateFacture) }),
      ...(dateEcheance && { dateEcheance: new Date(dateEcheance) }),
      ...(totalHT !== undefined && { totalHT: new Decimal(totalHT) }),
      ...(totalTVA !== undefined && { totalTVA: new Decimal(totalTVA) }),
      ...(totalTTC !== undefined && { totalTTC: new Decimal(totalTTC), soldeRestant }),
      ...(notes !== undefined && { notes }),
      ...(statut && { statut }),
    },
    include: {
      fournisseur: true,
    },
  });

  res.json({
    success: true,
    data: facture,
    message: 'Facture fournisseur mise à jour avec succès',
  });
};

/**
 * Supprime une facture fournisseur
 */
export const deleteFactureFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  // Vérifier que la facture existe
  const facture = await prisma.factureFournisseur.findUnique({
    where: { id },
    include: { reglementsFournisseur: true },
  });

  if (!facture) {
    throw new NotFoundError('Facture fournisseur');
  }

  // Vérifier qu'il n'y a pas de règlements associés
  if (facture.reglementsFournisseur.length > 0) {
    res.status(400).json({
      success: false,
      error: 'Impossible de supprimer une facture avec des règlements associés',
    });
    return;
  }

  await prisma.factureFournisseur.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Facture fournisseur supprimée avec succès',
  });
};

/**
 * Récupère les statistiques des factures fournisseur
 */
export const getFacturesFournisseurStats = async (req: Request, res: Response): Promise<void> => {
  const [totalFactures, facturesAPayer, facturesPayees, totaux] = await Promise.all([
    prisma.factureFournisseur.count(),
    prisma.factureFournisseur.count({ where: { statut: 'A_PAYER' } }),
    prisma.factureFournisseur.count({ where: { statut: 'PAYEE' } }),
    prisma.factureFournisseur.aggregate({
      _sum: {
        totalTTC: true,
        soldeRestant: true,
      },
    }),
  ]);

  res.json({
    success: true,
    data: {
      totalFactures,
      facturesAPayer,
      facturesPayees,
      montantTotal: totaux._sum.totalTTC || 0,
      soldeRestantTotal: totaux._sum.soldeRestant || 0,
    },
  });
};
