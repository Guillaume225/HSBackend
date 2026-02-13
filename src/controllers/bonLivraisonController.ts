import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError, AppError } from '../middlewares/index.js';
import { generateDocumentNumber, PaginationQuery } from '../utils/index.js';
import { generateBonLivraisonPDF } from '../services/index.js';

export const getBonsLivraison = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;
  const statut = req.query.statut as string | undefined;
  const clientId = req.query.clientId as string | undefined;
  const nonFacture = req.query.nonFacture === 'true';

  const skip = (page - 1) * limit;

  const where: any = {};

  if (search) {
    where.OR = [
      { numero: { contains: search } },
      { client: { raisonSociale: { contains: search } } },
      { commande: { numero: { contains: search } } },
    ];
  }

  if (statut) {
    where.statut = statut;
  }

  if (clientId) {
    where.clientId = clientId;
  }

  // Filtrer les BL non facturés (utiliser la relation facture)
  if (nonFacture) {
    where.facture = null;
  }

  // Inclure plus de données si on filtre les non-facturés (pour la création de facture)
  const includeCommande = nonFacture 
    ? { 
        include: { 
          lignes: { 
            include: { article: true },
            orderBy: { ordre: 'asc' as const }
          }
        } 
      }
    : { select: { id: true, numero: true } };

  const [bonsLivraison, total] = await Promise.all([
    prisma.bonLivraison.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'dateLivraison']: sortOrder || 'desc' },
      include: {
        client: nonFacture ? true : { select: { id: true, raisonSociale: true } },
        commande: includeCommande,
        lignes: nonFacture ? { include: { article: true } } : false,
        _count: { select: { lignes: true } },
      },
    }),
    prisma.bonLivraison.count({ where }),
  ]);

  res.json({
    success: true,
    data: bonsLivraison,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getBonLivraisonById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const bonLivraison = await prisma.bonLivraison.findUnique({
    where: { id },
    include: {
      client: true,
      commande: {
        include: {
          lignes: { include: { article: true } },
        },
      },
      lignes: {
        include: { article: true },
        orderBy: { ordre: 'asc' },
      },
      facture: { select: { id: true, numero: true } },
    },
  });

  if (!bonLivraison) {
    throw new NotFoundError('Bon de livraison');
  }

  res.json({
    success: true,
    data: bonLivraison,
  });
};

export const createBonLivraison = async (req: Request, res: Response): Promise<void> => {
  const { commandeId, adresseLivraison, lignes: lignesInput, notes, dateLivraison } = req.body;

  // Vérifier la commande
  const commande = await prisma.commande.findUnique({
    where: { id: commandeId },
    include: { client: true, lignes: { include: { article: true } } },
  });

  if (!commande) {
    throw new NotFoundError('Commande');
  }

  if (commande.statut === 'ANNULEE') {
    throw new AppError('Impossible de créer un BL pour une commande annulée', 400);
  }

  // Générer le numéro
  const numero = await generateDocumentNumber('bonLivraison');

  // Utiliser les lignes fournies ou générer à partir de la commande
  const lignes = lignesInput || commande.lignes.map((l: any) => ({
    articleId: l.articleId,
    designation: l.designation,
    quantite: Number(l.quantite),
  }));

  // Créer le bon de livraison
  const bonLivraison = await prisma.bonLivraison.create({
    data: {
      numero,
      commandeId,
      clientId: commande.clientId,
      dateLivraison: dateLivraison ? new Date(dateLivraison) : new Date(),
      adresseLivraison: adresseLivraison || commande.client.adresse,
      notes,
      lignes: {
        create: lignes.map((l: any, index: number) => ({
          articleId: l.articleId,
          designation: l.designation || commande.lignes.find((cl: any) => cl.articleId === l.articleId)?.designation || '',
          quantite: l.quantite,
          ordre: index,
        })),
      },
    },
    include: {
      client: true,
      commande: true,
      lignes: { include: { article: true } },
    },
  });

  // Mettre à jour les quantités livrées sur la commande
  for (const ligne of lignes) {
    await prisma.ligneCommande.updateMany({
      where: {
        commandeId,
        articleId: ligne.articleId,
      },
      data: {
        quantiteLivree: { increment: ligne.quantite },
      },
    });
  }

  // Vérifier si la commande est complètement livrée
  const lignesCommande = await prisma.ligneCommande.findMany({
    where: { commandeId },
  });

  const toutLivre = lignesCommande.every(
    (l: any) => Number(l.quantiteLivree) >= Number(l.quantite)
  );

  if (toutLivre) {
    await prisma.commande.update({
      where: { id: commandeId },
      data: { statut: 'LIVREE' },
    });
  }

  res.status(201).json({
    success: true,
    data: bonLivraison,
    message: 'Bon de livraison créé avec succès',
  });
};

export const updateBonLivraison = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { adresseLivraison, statut, notes } = req.body;

  const existing = await prisma.bonLivraison.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Bon de livraison');
  }

  const bonLivraison = await prisma.bonLivraison.update({
    where: { id },
    data: {
      ...(adresseLivraison && { adresseLivraison }),
      ...(statut && { statut }),
      ...(notes !== undefined && { notes }),
    },
    include: {
      client: true,
      commande: true,
      lignes: { include: { article: true } },
    },
  });

  res.json({
    success: true,
    data: bonLivraison,
    message: 'Bon de livraison mis à jour avec succès',
  });
};

export const deleteBonLivraison = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existing = await prisma.bonLivraison.findUnique({
    where: { id },
    include: { facture: true, lignes: true },
  });

  if (!existing) {
    throw new NotFoundError('Bon de livraison');
  }

  if (existing.facture) {
    throw new AppError('Impossible de supprimer un BL facturé', 400);
  }

  if (existing.statut === 'LIVRE') {
    throw new AppError('Impossible de supprimer un BL déjà livré', 400);
  }

  // Annuler les quantités livrées sur la commande
  for (const ligne of existing.lignes) {
    await prisma.ligneCommande.updateMany({
      where: {
        commandeId: existing.commandeId,
        articleId: ligne.articleId,
      },
      data: {
        quantiteLivree: { decrement: Number(ligne.quantite) },
      },
    });
  }

  await prisma.bonLivraison.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Bon de livraison supprimé avec succès',
  });
};

export const getBonLivraisonPDF = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const bl = await prisma.bonLivraison.findUnique({
    where: { id },
    include: {
      client: true,
      commande: true,
      lignes: { include: { article: true } },
    },
  });

  if (!bl) {
    throw new NotFoundError('Bon de livraison');
  }

  const pdfBuffer = await generateBonLivraisonPDF({
    numero: bl.numero,
    date: bl.dateLivraison,
    client: bl.client,
    lignes: bl.lignes.map((l: any) => ({
      designation: l.designation,
      quantite: Number(l.quantite),
      prixUnitaireHT: 0,
      tauxTVA: 0,
      montantHT: 0,
    })),
    totalHT: 0,
    totalTVA: 0,
    totalTTC: 0,
    notes: bl.notes,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${bl.numero}.pdf"`);
  res.send(pdfBuffer);
};

export const getBonLivraisonStats = async (req: Request, res: Response): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalBL, blCeMois, clientsResult] = await Promise.all([
    prisma.bonLivraison.count(),
    prisma.bonLivraison.count({
      where: {
        dateLivraison: { gte: startOfMonth },
      },
    }),
    prisma.bonLivraison.groupBy({
      by: ['clientId'],
    }),
  ]);

  res.json({
    success: true,
    data: {
      totalBL,
      blCeMois,
      clientsLivres: clientsResult.length,
    },
  });
};
