import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError, AppError } from '../middlewares/index.js';
import { 
  generateDocumentNumber, 
  calculerLigne, 
  calculerTotaux,
  PaginationQuery 
} from '../utils/index.js';

export const getCommandes = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;
  const statut = req.query.statut as string | undefined;
  const clientId = req.query.clientId as string | undefined;

  const skip = (page - 1) * limit;

  const where: any = {};

  if (search) {
    where.OR = [
      { numero: { contains: search } },
      { client: { raisonSociale: { contains: search } } },
    ];
  }

  if (statut) {
    where.statut = statut;
  }

  if (clientId) {
    where.clientId = clientId;
  }

  const [commandes, total] = await Promise.all([
    prisma.commande.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'dateCommande']: sortOrder || 'desc' },
      include: {
        client: {
          select: { id: true, raisonSociale: true, nom: true, adresse: true },
        },
        lignes: {
          include: { article: true },
          orderBy: { ordre: 'asc' },
        },
        _count: { select: { lignes: true, bonsLivraison: true } },
      },
    }),
    prisma.commande.count({ where }),
  ]);

  res.json({
    success: true,
    data: commandes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getCommandeById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const commande = await prisma.commande.findUnique({
    where: { id },
    include: {
      client: true,
      devis: { select: { id: true, numero: true } },
      lignes: {
        include: { article: true },
        orderBy: { ordre: 'asc' },
      },
      bonsLivraison: {
        select: { id: true, numero: true, dateLivraison: true, statut: true },
      },
      factures: { select: { id: true, numero: true } },
      createdBy: {
        select: { id: true, nom: true },
      },
    },
  });

  if (!commande) {
    throw new NotFoundError('Commande');
  }

  res.json({
    success: true,
    data: commande,
  });
};

export const createCommande = async (req: Request, res: Response): Promise<void> => {
  const { clientId, devisId, lignes, notes } = req.body;
  const userId = req.user?.userId;

  // Vérifier le client
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) {
    throw new NotFoundError('Client');
  }

  // Générer le numéro
  const numero = await generateDocumentNumber('commande');

  // Calculer les lignes
  const lignesCalculees = await Promise.all(
    lignes.map(async (ligne: any, index: number) => {
      const article = await prisma.article.findUnique({ where: { id: ligne.articleId } });
      if (!article) {
        throw new NotFoundError(`Article ${ligne.articleId}`);
      }

      const prixHT = ligne.prixUnitaireHT ?? Number(article.prixUnitaireHT);
      const tva = ligne.tauxTVA ?? Number(article.tauxTVA);
      const calcul = calculerLigne({
        quantite: ligne.quantite,
        prixUnitaireHT: prixHT,
        tauxTVA: tva,
      });

      return {
        articleId: ligne.articleId,
        designation: ligne.designation || article.designation,
        quantite: ligne.quantite,
        prixUnitaireHT: prixHT,
        tauxTVA: tva,
        ...calcul,
        ordre: index,
      };
    })
  );

  const totaux = calculerTotaux(lignesCalculees);

  // Créer la commande
  const commande = await prisma.commande.create({
    data: {
      numero,
      clientId,
      devisId,
      ...totaux,
      notes,
      lignes: {
        create: lignesCalculees,
      },
    },
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  res.status(201).json({
    success: true,
    data: commande,
    message: 'Commande créée avec succès',
  });
};

export const updateCommande = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { lignes, notes } = req.body;

  const existing = await prisma.commande.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Commande');
  }

  if (existing.statut !== 'EN_COURS') {
    throw new AppError('Seules les commandes en cours peuvent être modifiées', 400);
  }

  let updateData: any = { notes };

  if (lignes) {
    const lignesCalculees = await Promise.all(
      lignes.map(async (ligne: any, index: number) => {
        const article = await prisma.article.findUnique({ where: { id: ligne.articleId } });
        if (!article) {
          throw new NotFoundError(`Article ${ligne.articleId}`);
        }

        const prixHT = ligne.prixUnitaireHT ?? Number(article.prixUnitaireHT);
        const tva = ligne.tauxTVA ?? Number(article.tauxTVA);
        const calcul = calculerLigne({
          quantite: ligne.quantite,
          prixUnitaireHT: prixHT,
          tauxTVA: tva,
        });

        return {
          articleId: ligne.articleId,
          designation: ligne.designation || article.designation,
          quantite: ligne.quantite,
          prixUnitaireHT: prixHT,
          tauxTVA: tva,
          ...calcul,
          ordre: index,
        };
      })
    );

    const totaux = calculerTotaux(lignesCalculees);
    updateData = { ...updateData, ...totaux };

    await prisma.ligneCommande.deleteMany({ where: { commandeId: id } });
    await prisma.ligneCommande.createMany({
      data: lignesCalculees.map((l) => ({ ...l, commandeId: id })),
    });
  }

  const commande = await prisma.commande.update({
    where: { id },
    data: updateData,
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  res.json({
    success: true,
    data: commande,
    message: 'Commande mise à jour avec succès',
  });
};

export const updateStatutCommande = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { statut } = req.body;

  const existing = await prisma.commande.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Commande');
  }

  const commande = await prisma.commande.update({
    where: { id },
    data: { statut },
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  res.json({
    success: true,
    data: commande,
    message: `Statut de la commande mis à jour: ${statut}`,
  });
};

export const deleteCommande = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existing = await prisma.commande.findUnique({
    where: { id },
    include: { _count: { select: { bonsLivraison: true } } },
  });

  if (!existing) {
    throw new NotFoundError('Commande');
  }

  if (existing._count.bonsLivraison > 0) {
    throw new AppError('Impossible de supprimer une commande avec des bons de livraison', 400);
  }

  if (existing.statut !== 'EN_COURS') {
    throw new AppError('Seules les commandes en cours peuvent être supprimées', 400);
  }

  await prisma.commande.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Commande supprimée avec succès',
  });
};

export const getCommandeStats = async (req: Request, res: Response): Promise<void> => {
  const [
    totalCommandes,
    commandesEnCours,
    commandesLivrees,
    commandesFacturees,
    chiffreAffairesTotal,
  ] = await Promise.all([
    prisma.commande.count(),
    prisma.commande.count({ where: { statut: 'EN_COURS' } }),
    prisma.commande.count({ where: { statut: 'LIVREE' } }),
    prisma.commande.count({ where: { statut: 'FACTUREE' } }),
    prisma.commande.aggregate({
      _sum: { totalTTC: true },
    }),
  ]);

  // Chiffre d'affaires du mois en cours
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const chiffreAffairesMois = await prisma.commande.aggregate({
    where: {
      dateCommande: { gte: startOfMonth },
    },
    _sum: { totalTTC: true },
  });

  res.json({
    success: true,
    data: {
      totalCommandes,
      commandesEnCours,
      commandesLivrees,
      commandesFacturees,
      chiffreAffairesTotal: Number(chiffreAffairesTotal._sum.totalTTC || 0),
      chiffreAffairesMois: Number(chiffreAffairesMois._sum.totalTTC || 0),
    },
  });
};
