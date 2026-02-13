import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError } from '../middlewares/index.js';
import { generateFournisseurCode, PaginationQuery } from '../utils/index.js';

export const getFournisseurs = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;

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

  const [fournisseurs, total] = await Promise.all([
    prisma.fournisseur.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'createdAt']: sortOrder || 'desc' },
      include: {
        _count: {
          select: { facturesFournisseur: true },
        },
      },
    }),
    prisma.fournisseur.count({ where }),
  ]);

  res.json({
    success: true,
    data: fournisseurs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getFournisseurById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const fournisseur = await prisma.fournisseur.findUnique({
    where: { id },
    include: {
      facturesFournisseur: {
        orderBy: { dateFacture: 'desc' },
        take: 10,
      },
      _count: {
        select: { facturesFournisseur: true },
      },
    },
  });

  if (!fournisseur) {
    throw new NotFoundError('Fournisseur');
  }

  // Calcul du solde fournisseur
  const soldeFournisseur = await prisma.factureFournisseur.aggregate({
    where: {
      fournisseurId: id,
      statut: { in: ['A_PAYER', 'PARTIELLEMENT_PAYEE'] },
    },
    _sum: { soldeRestant: true },
  });

  res.json({
    success: true,
    data: {
      ...fournisseur,
      soldeFournisseur: soldeFournisseur._sum.soldeRestant || 0,
    },
  });
};

export const createFournisseur = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;

  const code = await generateFournisseurCode();

  const fournisseur = await prisma.fournisseur.create({
    data: {
      ...data,
      code,
    },
  });

  res.status(201).json({
    success: true,
    data: fournisseur,
    message: 'Fournisseur créé avec succès',
  });
};

export const updateFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = req.body;

  const existing = await prisma.fournisseur.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Fournisseur');
  }

  const fournisseur = await prisma.fournisseur.update({
    where: { id },
    data,
  });

  res.json({
    success: true,
    data: fournisseur,
    message: 'Fournisseur mis à jour avec succès',
  });
};

export const deleteFournisseur = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existing = await prisma.fournisseur.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Fournisseur');
  }

  const hasFactures = await prisma.factureFournisseur.findFirst({ where: { fournisseurId: id } });
  if (hasFactures) {
    await prisma.fournisseur.update({
      where: { id },
      data: { actif: false },
    });

    res.json({
      success: true,
      message: 'Fournisseur désactivé (des factures sont liées)',
    });
    return;
  }

  await prisma.fournisseur.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Fournisseur supprimé avec succès',
  });
};
