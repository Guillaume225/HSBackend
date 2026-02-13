import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError, AppError } from '../middlewares/index.js';
import { 
  generateDocumentNumber, 
  calculerLigne, 
  calculerTotaux,
  PaginationQuery 
} from '../utils/index.js';
import { sendDevisEmail, generateDevisPDF } from '../services/index.js';

export const getDevis = async (req: Request, res: Response): Promise<void> => {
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

  const [devisList, total] = await Promise.all([
    prisma.devis.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'dateDevis']: sortOrder || 'desc' },
      include: {
        client: {
          select: { id: true, raisonSociale: true, email: true },
        },
        _count: { select: { lignes: true } },
      },
    }),
    prisma.devis.count({ where }),
  ]);

  res.json({
    success: true,
    data: devisList,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getDevisById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const devis = await prisma.devis.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: {
        include: { article: true },
        orderBy: { ordre: 'asc' },
      },
      createdBy: {
        select: { id: true, nom: true, email: true },
      },
    },
  });

  if (!devis) {
    throw new NotFoundError('Devis');
  }

  res.json({
    success: true,
    data: devis,
  });
};

export const createDevis = async (req: Request, res: Response): Promise<void> => {
  const { clientId, dateValidite, lignes, notes } = req.body;
  const userId = req.user?.userId;

  // Vérifier le client
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) {
    throw new NotFoundError('Client');
  }

  // Générer le numéro
  const numero = await generateDocumentNumber('devis');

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

  // Créer le devis (createdById omis car l'utilisateur peut ne pas exister en base)
  const devis = await prisma.devis.create({
    data: {
      numero,
      clientId,
      dateValidite: new Date(dateValidite),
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
    data: devis,
    message: 'Devis créé avec succès',
  });
};

export const updateDevis = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { dateValidite, lignes, notes } = req.body;

  const existing = await prisma.devis.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Devis');
  }

  if (existing.statut !== 'BROUILLON') {
    throw new AppError('Seuls les devis en brouillon peuvent être modifiés', 400);
  }

  let updateData: any = { notes };

  if (dateValidite) {
    updateData.dateValidite = new Date(dateValidite);
  }

  if (lignes) {
    // Recalculer les lignes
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

    // Supprimer les anciennes lignes et créer les nouvelles
    await prisma.ligneDevis.deleteMany({ where: { devisId: id } });
    await prisma.ligneDevis.createMany({
      data: lignesCalculees.map((l) => ({ ...l, devisId: id })),
    });
  }

  const devis = await prisma.devis.update({
    where: { id },
    data: updateData,
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  res.json({
    success: true,
    data: devis,
    message: 'Devis mis à jour avec succès',
  });
};

export const updateStatutDevis = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { statut } = req.body;

  const existing = await prisma.devis.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Devis');
  }

  const devis = await prisma.devis.update({
    where: { id },
    data: { statut },
    include: {
      client: true,
      lignes: {
        include: { article: true },
        orderBy: { ordre: 'asc' },
      },
    },
  });

  res.json({
    success: true,
    data: devis,
    message: `Statut du devis mis à jour: ${statut}`,
  });
};

export const deleteDevis = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existing = await prisma.devis.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Devis');
  }

  if (existing.statut !== 'BROUILLON') {
    throw new AppError('Seuls les devis en brouillon peuvent être supprimés', 400);
  }

  await prisma.devis.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Devis supprimé avec succès',
  });
};

export const envoyerDevisEmail = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { to, subject, message } = req.body;

  const devis = await prisma.devis.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  if (!devis) {
    throw new NotFoundError('Devis');
  }

  const email = to || devis.client.email;
  if (!email) {
    throw new AppError('Aucune adresse email disponible', 400);
  }

  // Générer le PDF
  const pdfBuffer = await generateDevisPDF({
    numero: devis.numero,
    date: devis.dateDevis,
    dateValidite: devis.dateValidite,
    client: devis.client,
    lignes: devis.lignes.map((l: any) => ({
      designation: l.designation,
      quantite: Number(l.quantite),
      prixUnitaireHT: Number(l.prixUnitaireHT),
      tauxTVA: Number(l.tauxTVA),
      montantHT: Number(l.montantHT),
    })),
    totalHT: Number(devis.totalHT),
    totalTVA: Number(devis.totalTVA),
    totalTTC: Number(devis.totalTTC),
    notes: devis.notes,
  });

  // Envoyer l'email
  const success = await sendDevisEmail(
    email,
    devis.numero,
    devis.client.raisonSociale,
    Number(devis.totalTTC),
    devis.dateValidite,
    pdfBuffer
  );

  if (success) {
    await prisma.devis.update({
      where: { id },
      data: {
        statut: 'ENVOYE',
      },
    });
  }

  res.json({
    success,
    message: success ? 'Devis envoyé par email avec succès' : 'Erreur lors de l\'envoi de l\'email',
  });
};

export const transformerDevis = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { type } = req.body; // 'commande' ou 'facture'

  const devis = await prisma.devis.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: true,
    },
  });

  if (!devis) {
    throw new NotFoundError('Devis');
  }

  if (devis.statut !== 'ACCEPTE') {
    throw new AppError('Seuls les devis acceptés peuvent être transformés', 400);
  }

  if (type === 'commande') {
    const numero = await generateDocumentNumber('commande');

    const commande = await prisma.commande.create({
      data: {
        numero,
        clientId: devis.clientId,
        devisId: devis.id,
        totalHT: devis.totalHT,
        totalTVA: devis.totalTVA,
        totalTTC: devis.totalTTC,
        notes: devis.notes,
        lignes: {
          create: devis.lignes.map((l: any) => ({
            articleId: l.articleId,
            designation: l.designation,
            quantite: l.quantite,
            prixUnitaireHT: l.prixUnitaireHT,
            tauxTVA: l.tauxTVA,
            montantHT: l.montantHT,
            montantTVA: l.montantTVA,
            montantTTC: l.montantTTC,
            ordre: l.ordre,
          })),
        },
      },
      include: { client: true, lignes: true },
    });

    await prisma.devis.update({
      where: { id },
      data: { statut: 'TRANSFORME' },
    });

    res.json({
      success: true,
      data: commande,
      message: 'Devis transformé en commande avec succès',
    });
  } else if (type === 'facture') {
    const numero = await generateDocumentNumber('facture');
    const dateEcheance = new Date();
    dateEcheance.setDate(dateEcheance.getDate() + 30);

    const facture = await prisma.facture.create({
      data: {
        numero,
        clientId: devis.clientId,
        devisId: devis.id,
        dateEcheance,
        totalHT: devis.totalHT,
        totalTVA: devis.totalTVA,
        totalTTC: devis.totalTTC,
        soldeRestant: devis.totalTTC,
        notes: devis.notes,
        lignes: {
          create: devis.lignes.map((l: any) => ({
            articleId: l.articleId,
            designation: l.designation,
            quantite: l.quantite,
            prixUnitaireHT: l.prixUnitaireHT,
            tauxTVA: l.tauxTVA,
            montantHT: l.montantHT,
            montantTVA: l.montantTVA,
            montantTTC: l.montantTTC,
            ordre: l.ordre,
          })),
        },
      },
      include: { client: true, lignes: true },
    });

    await prisma.devis.update({
      where: { id },
      data: { statut: 'TRANSFORME' },
    });

    res.json({
      success: true,
      data: facture,
      message: 'Devis transformé en facture avec succès',
    });
  } else {
    throw new AppError('Type de transformation invalide. Utilisez "commande" ou "facture"', 400);
  }
};

export const getDevisPDF = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const devis = await prisma.devis.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  if (!devis) {
    throw new NotFoundError('Devis');
  }

  const pdfBuffer = await generateDevisPDF({
    numero: devis.numero,
    date: devis.dateDevis,
    dateValidite: devis.dateValidite,
    client: devis.client,
    lignes: devis.lignes.map((l: any) => ({
      designation: l.designation,
      quantite: Number(l.quantite),
      prixUnitaireHT: Number(l.prixUnitaireHT),
      tauxTVA: Number(l.tauxTVA),
      montantHT: Number(l.montantHT),
    })),
    totalHT: Number(devis.totalHT),
    totalTVA: Number(devis.totalTVA),
    totalTTC: Number(devis.totalTTC),
    notes: devis.notes,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${devis.numero}.pdf"`);
  res.send(pdfBuffer);
};

export const getDevisStats = async (req: Request, res: Response): Promise<void> => {
  const [
    totalDevis,
    devisBrouillon,
    devisEnvoyes,
    devisAcceptes,
    devisRefuses,
    devisTransformes,
    montantAccepte,
  ] = await Promise.all([
    prisma.devis.count(),
    prisma.devis.count({ where: { statut: 'BROUILLON' } }),
    prisma.devis.count({ where: { statut: 'ENVOYE' } }),
    prisma.devis.count({ where: { statut: 'ACCEPTE' } }),
    prisma.devis.count({ where: { statut: 'REFUSE' } }),
    prisma.devis.count({ where: { statut: 'TRANSFORME' } }),
    prisma.devis.aggregate({
      where: { statut: 'ACCEPTE' },
      _sum: { totalTTC: true },
    }),
  ]);

  const tauxConversion = totalDevis > 0 
    ? ((devisAcceptes + devisTransformes) / totalDevis) * 100 
    : 0;

  res.json({
    success: true,
    data: {
      totalDevis,
      devisBrouillon,
      devisEnvoyes,
      devisAcceptes,
      devisRefuses,
      devisTransformes,
      montantTotalAccepte: Number(montantAccepte._sum.totalTTC || 0),
      tauxConversion: Math.round(tauxConversion * 100) / 100,
    },
  });
};

/**
 * Récupère l'historique d'un devis
 * Pour l'instant retourne un tableau vide car pas de table historique
 */
export const getDevisHistorique = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  // Vérifier que le devis existe
  const devis = await prisma.devis.findUnique({ where: { id } });
  if (!devis) {
    throw new NotFoundError('Devis');
  }

  // Pour l'instant, retourne un historique basique basé sur les dates du devis
  const historique = [
    {
      id: `${id}-creation`,
      devisId: id,
      action: 'creation',
      description: `Devis ${devis.numero} créé`,
      date: devis.createdAt,
    },
  ];

  res.json({
    success: true,
    data: historique,
  });
};
