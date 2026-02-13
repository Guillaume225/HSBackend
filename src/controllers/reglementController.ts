import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError, AppError } from '../middlewares/index.js';
import { 
  generateDocumentNumber, 
  calculerSoldeFacture,
  determinerStatutFacture,
  PaginationQuery 
} from '../utils/index.js';

export const getReglements = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;
  const factureId = req.query.factureId as string | undefined;
  const clientId = req.query.clientId as string | undefined;
  const mode = req.query.mode as string | undefined;

  const skip = (page - 1) * limit;

  const where: any = {};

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

  // Filtrer par client via la facture associée
  if (clientId) {
    where.facture = {
      ...where.facture,
      clientId: clientId,
    };
  }

  if (mode) {
    where.mode = mode;
  }

  const [reglements, total] = await Promise.all([
    prisma.reglement.findMany({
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
    prisma.reglement.count({ where }),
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

export const getReglementById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const reglement = await prisma.reglement.findUnique({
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
    throw new NotFoundError('Règlement');
  }

  res.json({
    success: true,
    data: reglement,
  });
};

export const createReglement = async (req: Request, res: Response): Promise<void> => {
  const { factureId, montant, modeReglement, mode, reference, dateReglement, banque, notes } = req.body;

  // Convertir le mode de règlement (support des formats legacy)
  const modeMap: Record<string, string> = {
    'cheque_comptant': 'CHEQUE',
    'virement': 'VIREMENT',
  };
  const modeValue = modeMap[modeReglement || mode] || modeReglement || mode;

  // Vérifier la facture
  const facture = await prisma.facture.findUnique({
    where: { id: factureId },
    include: { reglements: true },
  });

  if (!facture) {
    throw new NotFoundError('Facture');
  }

  if (facture.statut === 'ANNULEE') {
    throw new AppError('Impossible d\'ajouter un règlement à une facture annulée', 400);
  }

  // Calculer le solde actuel
  const soldeActuel = Number(facture.soldeRestant);
  const montantReglement = Number(montant);

  if (montantReglement > soldeActuel) {
    throw new AppError(`Le montant du règlement (${montantReglement} €) dépasse le solde restant (${soldeActuel} €)`, 400);
  }

  // Créer le règlement
  const reglement = await prisma.reglement.create({
    data: {
      factureId,
      clientId: facture.clientId,
      montant: montantReglement,
      mode: modeValue,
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
  const nouveauStatut = determinerStatutFacture(Number(facture.totalTTC), nouveauSolde);

  await prisma.facture.update({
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

export const updateReglement = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { mode, reference, dateReglement, banque, notes } = req.body;

  const existing = await prisma.reglement.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Règlement');
  }

  // On ne peut pas modifier le montant d'un règlement
  const reglement = await prisma.reglement.update({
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

export const deleteReglement = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existing = await prisma.reglement.findUnique({
    where: { id },
    include: { facture: true },
  });

  if (!existing) {
    throw new NotFoundError('Règlement');
  }

  // Supprimer le règlement
  await prisma.reglement.delete({ where: { id } });

  // Recalculer le solde de la facture
  const reglements = await prisma.reglement.findMany({
    where: { factureId: existing.factureId },
  });

  const totalRegle = reglements.reduce((sum, r) => sum + Number(r.montant), 0);
  const nouveauSolde = Number(existing.facture.totalTTC) - totalRegle;
  const nouveauStatut = determinerStatutFacture(Number(existing.facture.totalTTC), nouveauSolde);

  await prisma.facture.update({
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

export const getReglementsByFacture = async (req: Request, res: Response): Promise<void> => {
  const { factureId } = req.params;

  const facture = await prisma.facture.findUnique({
    where: { id: factureId },
    include: {
      client: { select: { raisonSociale: true } },
      reglements: {
        orderBy: { dateReglement: 'desc' },
      },
    },
  });

  if (!facture) {
    throw new NotFoundError('Facture');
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

export const getReglementStats = async (req: Request, res: Response): Promise<void> => {
  // Date du premier jour du mois en cours
  const now = new Date();
  const debutMois = new Date(now.getFullYear(), now.getMonth(), 1);

  // Récupérer les totaux de tous les règlements
  const totalAll = await prisma.reglement.aggregate({
    _sum: { montant: true },
    _count: true,
  });

  // Règlements du mois en cours
  const reglementsThisMonth = await prisma.reglement.aggregate({
    _sum: { montant: true },
    _count: true,
    where: {
      dateReglement: { gte: debutMois },
    },
  });

  // Par mode de paiement (support des deux formats)
  const parCheque = await prisma.reglement.aggregate({
    _sum: { montant: true },
    where: { mode: { in: ['CHEQUE', 'cheque_comptant'] } },
  });

  const parVirement = await prisma.reglement.aggregate({
    _sum: { montant: true },
    where: { mode: { in: ['VIREMENT', 'virement'] } },
  });

  res.json({
    success: true,
    data: {
      totalReglements: totalAll._count || 0,
      montantTotalEncaisse: Number(totalAll._sum.montant) || 0,
      reglementsCeMois: reglementsThisMonth._count || 0,
      montantCeMois: Number(reglementsThisMonth._sum.montant) || 0,
      parCheque: Number(parCheque._sum.montant) || 0,
      parVirement: Number(parVirement._sum.montant) || 0,
    },
  });
};
