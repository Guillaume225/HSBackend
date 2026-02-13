import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError } from '../middlewares/index.js';
import { PaginationQuery } from '../utils/index.js';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * Récupère tous les règlements fournisseur avec pagination et filtres
 */
export const getReglementsFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;
  const fournisseurId = req.query.fournisseurId as string | undefined;
  const factureFournisseurId = req.query.factureFournisseurId as string | undefined;
  const mode = req.query.mode as string | undefined;

  const skip = (page - 1) * limit;

  const where: any = {};

  if (search) {
    where.OR = [
      { reference: { contains: search } },
      { factureFournisseur: { numero: { contains: search } } },
      { factureFournisseur: { fournisseur: { raisonSociale: { contains: search } } } },
    ];
  }

  if (factureFournisseurId) {
    where.factureFournisseurId = factureFournisseurId;
  }

  // Filtrer par fournisseur via la facture associée
  if (fournisseurId) {
    where.factureFournisseur = {
      ...where.factureFournisseur,
      fournisseurId: fournisseurId,
    };
  }

  if (mode) {
    where.mode = mode;
  }

  const [reglements, total] = await Promise.all([
    prisma.reglementFournisseur.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'dateReglement']: sortOrder || 'desc' },
      include: {
        factureFournisseur: {
          include: {
            fournisseur: {
              select: {
                id: true,
                code: true,
                raisonSociale: true,
              },
            },
          },
        },
      },
    }),
    prisma.reglementFournisseur.count({ where }),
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

/**
 * Récupère un règlement fournisseur par son ID
 */
export const getReglementFournisseurById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const reglement = await prisma.reglementFournisseur.findUnique({
    where: { id },
    include: {
      factureFournisseur: {
        include: {
          fournisseur: true,
        },
      },
    },
  });

  if (!reglement) {
    throw new NotFoundError('Règlement fournisseur');
  }

  res.json({
    success: true,
    data: reglement,
  });
};

/**
 * Crée un nouveau règlement fournisseur
 */
export const createReglementFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { factureFournisseurId, montant, dateReglement, mode, reference, notes } = req.body;

  // Vérifier que la facture existe
  const facture = await prisma.factureFournisseur.findUnique({
    where: { id: factureFournisseurId },
  });

  if (!facture) {
    throw new NotFoundError('Facture fournisseur');
  }

  // Vérifier que le montant ne dépasse pas le solde restant
  const montantDecimal = new Decimal(montant);
  if (montantDecimal.greaterThan(facture.soldeRestant)) {
    res.status(400).json({
      success: false,
      error: `Le montant du règlement (${montant}) dépasse le solde restant (${facture.soldeRestant})`,
    });
    return;
  }

  // Calculer le nouveau solde restant
  const nouveauSolde = facture.soldeRestant.minus(montantDecimal);
  const nouveauStatut = nouveauSolde.isZero() ? 'PAYEE' : 'PARTIELLEMENT_PAYEE';

  // Transaction pour créer le règlement et mettre à jour la facture
  const [reglement] = await prisma.$transaction([
    prisma.reglementFournisseur.create({
      data: {
        factureFournisseurId,
        montant: montantDecimal,
        dateReglement: dateReglement ? new Date(dateReglement) : new Date(),
        mode: mode || 'VIREMENT',
        reference,
        notes,
      },
      include: {
        factureFournisseur: {
          include: {
            fournisseur: true,
          },
        },
      },
    }),
    prisma.factureFournisseur.update({
      where: { id: factureFournisseurId },
      data: {
        soldeRestant: nouveauSolde,
        statut: nouveauStatut,
      },
    }),
  ]);

  res.status(201).json({
    success: true,
    data: reglement,
    message: 'Règlement fournisseur créé avec succès',
  });
};

/**
 * Met à jour un règlement fournisseur
 */
export const updateReglementFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { montant, dateReglement, mode, reference, notes } = req.body;

  // Vérifier que le règlement existe
  const existingReglement = await prisma.reglementFournisseur.findUnique({
    where: { id },
    include: { factureFournisseur: true },
  });

  if (!existingReglement) {
    throw new NotFoundError('Règlement fournisseur');
  }

  // Si le montant change, recalculer le solde de la facture
  if (montant !== undefined) {
    const ancienMontant = existingReglement.montant;
    const nouveauMontant = new Decimal(montant);
    const difference = nouveauMontant.minus(ancienMontant);
    
    const facture = existingReglement.factureFournisseur;
    const nouveauSolde = facture.soldeRestant.minus(difference);

    if (nouveauSolde.isNegative()) {
      res.status(400).json({
        success: false,
        error: 'Le nouveau montant dépasse le solde disponible',
      });
      return;
    }

    const nouveauStatut = nouveauSolde.isZero() ? 'PAYEE' : 
                          nouveauSolde.equals(facture.totalTTC) ? 'A_PAYER' : 'PARTIELLEMENT_PAYEE';

    await prisma.$transaction([
      prisma.reglementFournisseur.update({
        where: { id },
        data: {
          montant: nouveauMontant,
          ...(dateReglement && { dateReglement: new Date(dateReglement) }),
          ...(mode && { mode }),
          ...(reference !== undefined && { reference }),
          ...(notes !== undefined && { notes }),
        },
      }),
      prisma.factureFournisseur.update({
        where: { id: facture.id },
        data: {
          soldeRestant: nouveauSolde,
          statut: nouveauStatut,
        },
      }),
    ]);
  } else {
    await prisma.reglementFournisseur.update({
      where: { id },
      data: {
        ...(dateReglement && { dateReglement: new Date(dateReglement) }),
        ...(mode && { mode }),
        ...(reference !== undefined && { reference }),
        ...(notes !== undefined && { notes }),
      },
    });
  }

  const reglement = await prisma.reglementFournisseur.findUnique({
    where: { id },
    include: {
      factureFournisseur: {
        include: { fournisseur: true },
      },
    },
  });

  res.json({
    success: true,
    data: reglement,
    message: 'Règlement fournisseur mis à jour avec succès',
  });
};

/**
 * Supprime un règlement fournisseur
 */
export const deleteReglementFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  // Vérifier que le règlement existe
  const reglement = await prisma.reglementFournisseur.findUnique({
    where: { id },
    include: { factureFournisseur: true },
  });

  if (!reglement) {
    throw new NotFoundError('Règlement fournisseur');
  }

  // Recalculer le solde de la facture
  const facture = reglement.factureFournisseur;
  const nouveauSolde = facture.soldeRestant.plus(reglement.montant);
  const nouveauStatut = nouveauSolde.equals(facture.totalTTC) ? 'A_PAYER' : 'PARTIELLEMENT_PAYEE';

  await prisma.$transaction([
    prisma.reglementFournisseur.delete({ where: { id } }),
    prisma.factureFournisseur.update({
      where: { id: facture.id },
      data: {
        soldeRestant: nouveauSolde,
        statut: nouveauStatut,
      },
    }),
  ]);

  res.json({
    success: true,
    message: 'Règlement fournisseur supprimé avec succès',
  });
};

/**
 * Récupère les statistiques des règlements fournisseur
 */
export const getReglementsFournisseurStats = async (req: Request, res: Response): Promise<void> => {
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [totalReglements, reglementsCeMois, totaux, totauxCeMois] = await Promise.all([
    prisma.reglementFournisseur.count(),
    prisma.reglementFournisseur.count({
      where: {
        dateReglement: { gte: firstDayOfMonth },
      },
    }),
    prisma.reglementFournisseur.aggregate({
      _sum: { montant: true },
    }),
    prisma.reglementFournisseur.aggregate({
      where: {
        dateReglement: { gte: firstDayOfMonth },
      },
      _sum: { montant: true },
    }),
  ]);

  // Répartition par mode de paiement
  const parMode = await prisma.reglementFournisseur.groupBy({
    by: ['mode'],
    _sum: { montant: true },
    _count: true,
  });

  res.json({
    success: true,
    data: {
      totalReglements,
      reglementsCeMois,
      montantTotal: totaux._sum.montant || 0,
      montantCeMois: totauxCeMois._sum.montant || 0,
      parMode: parMode.map((p) => ({
        mode: p.mode,
        count: p._count,
        montant: p._sum.montant || 0,
      })),
    },
  });
};
