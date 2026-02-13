import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError } from '../middlewares/index.js';
import { generateClientCode } from '../utils/index.js';
import { CreateClientInput, UpdateClientInput, PaginationQuery } from '../utils/index.js';

export const getClients = async (req: Request, res: Response): Promise<void> => {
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

  const [clients, total] = await Promise.all([
    prisma.client.findMany({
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
    prisma.client.count({ where }),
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

export const getClientById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const client = await prisma.client.findUnique({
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
    throw new NotFoundError('Client');
  }

  // Calcul du solde client (total des factures impayées)
  const soldeClient = await prisma.facture.aggregate({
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

export const createClient = async (req: Request, res: Response): Promise<void> => {
  const data = req.body as CreateClientInput;

  const code = await generateClientCode();

  const client = await prisma.client.create({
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

export const updateClient = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = req.body as UpdateClientInput;

  const existingClient = await prisma.client.findUnique({ where: { id } });
  if (!existingClient) {
    throw new NotFoundError('Client');
  }

  const client = await prisma.client.update({
    where: { id },
    data,
  });

  res.json({
    success: true,
    data: client,
    message: 'Client mis à jour avec succès',
  });
};

export const deleteClient = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existingClient = await prisma.client.findUnique({ where: { id } });
  if (!existingClient) {
    throw new NotFoundError('Client');
  }

  // Vérifier s'il y a des documents liés
  const hasDocuments = await prisma.facture.findFirst({ where: { clientId: id } });
  if (hasDocuments) {
    // Désactiver au lieu de supprimer
    await prisma.client.update({
      where: { id },
      data: { actif: false },
    });

    res.json({
      success: true,
      message: 'Client désactivé (des documents sont liés)',
    });
    return;
  }

  await prisma.client.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Client supprimé avec succès',
  });
};

export const getClientStats = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const [totalFactures, totalPaye, facturesImpayees] = await Promise.all([
    prisma.facture.aggregate({
      where: { clientId: id },
      _sum: { totalTTC: true },
      _count: true,
    }),
    prisma.reglement.aggregate({
      where: { clientId: id },
      _sum: { montant: true },
    }),
    prisma.facture.count({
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
