import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError, AppError, ValidationError } from '../middlewares/index.js';
import { Decimal } from '@prisma/client/runtime/library';
import { 
  generateDocumentNumber, 
  calculerLigne, 
  calculerTotaux,
  determinerStatutFacture,
  PaginationQuery 
} from '../utils/index.js';
import { generateFacturePDF, sendFactureEmail } from '../services/index.js';

export const getFactures = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;
  const statut = req.query.statut as string | undefined;
  const clientId = req.query.clientId as string | undefined;
  const nonSoldees = req.query.nonSoldees === 'true';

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

  // Filtrer les factures non soldées (soldeRestant > 0)
  if (nonSoldees) {
    where.soldeRestant = { gt: 0 };
    where.statut = { not: 'ANNULEE' };
  }

  const [factures, total] = await Promise.all([
    prisma.facture.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'dateFacture']: sortOrder || 'desc' },
      include: {
        client: { select: { id: true, raisonSociale: true, nom: true } },
        _count: { select: { lignes: true, reglements: true } },
      },
    }),
    prisma.facture.count({ where }),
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

export const getFactureById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const facture = await prisma.facture.findUnique({
    where: { id },
    include: {
      client: true,
      devis: { select: { id: true, numero: true } },
      commande: { select: { id: true, numero: true } },
      bonLivraison: { select: { id: true, numero: true } },
      lignes: {
        include: { article: true },
        orderBy: { ordre: 'asc' },
      },
      reglements: {
        orderBy: { dateReglement: 'desc' },
      },
      createdBy: { select: { id: true, nom: true } },
    },
  });

  if (!facture) {
    throw new NotFoundError('Facture');
  }

  res.json({
    success: true,
    data: facture,
  });
};

export const createFacture = async (req: Request, res: Response): Promise<void> => {
  const { clientId, devisId, commandeId, bonLivraisonId, dateEcheance, lignes, mentionsLegales, notes } = req.body;
  const userId = req.user?.userId;
  
  // Vérifier si userId est un UUID valide (pas le dev-user fictif)
  const isValidUUID = userId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  const createdById = isValidUUID ? userId : null;

  // Vérifier le client
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) {
    throw new NotFoundError('Client');
  }

  // Vérifier si une facture existe déjà pour ce devis
  if (devisId) {
    const existingFactureDevis = await prisma.facture.findUnique({ where: { devisId } });
    if (existingFactureDevis) {
      throw new ValidationError('Une facture existe déjà pour ce devis');
    }
  }

  // Vérifier si une facture existe déjà pour ce bon de livraison
  if (bonLivraisonId) {
    const existingFactureBL = await prisma.facture.findUnique({ where: { bonLivraisonId } });
    if (existingFactureBL) {
      throw new ValidationError('Une facture existe déjà pour ce bon de livraison');
    }
  }

  // Générer le numéro
  const numero = await generateDocumentNumber('facture');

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

  // Créer la facture (exclure les champs null/undefined pour éviter les conflits de contrainte unique)
  const facture = await prisma.facture.create({
    data: {
      numero,
      clientId,
      ...(devisId ? { devisId } : {}),
      ...(commandeId ? { commandeId } : {}),
      ...(bonLivraisonId ? { bonLivraisonId } : {}),
      dateEcheance: new Date(dateEcheance),
      ...totaux,
      soldeRestant: totaux.totalTTC,
      mentionsLegales,
      notes,
      ...(createdById ? { createdById } : {}),
      lignes: {
        create: lignesCalculees,
      },
    },
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  // Mettre à jour le statut de la commande si liée
  if (commandeId) {
    await prisma.commande.update({
      where: { id: commandeId },
      data: { statut: 'FACTUREE' },
    });
  }

  res.status(201).json({
    success: true,
    data: facture,
    message: 'Facture créée avec succès',
  });
};

export const updateFacture = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { dateEcheance, lignes, mentionsLegales, notes } = req.body;

  const existing = await prisma.facture.findUnique({
    where: { id },
    include: { reglements: true },
  });

  if (!existing) {
    throw new NotFoundError('Facture');
  }

  if (existing.reglements.length > 0) {
    throw new AppError('Impossible de modifier une facture avec des règlements', 400);
  }

  let updateData: any = { mentionsLegales, notes };

  if (dateEcheance) {
    updateData.dateEcheance = new Date(dateEcheance);
  }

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
    updateData = { ...updateData, ...totaux, soldeRestant: totaux.totalTTC };

    await prisma.ligneFacture.deleteMany({ where: { factureId: id } });
    await prisma.ligneFacture.createMany({
      data: lignesCalculees.map((l) => ({ ...l, factureId: id })),
    });
  }

  const facture = await prisma.facture.update({
    where: { id },
    data: updateData,
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  res.json({
    success: true,
    data: facture,
    message: 'Facture mise à jour avec succès',
  });
};

export const deleteFacture = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existing = await prisma.facture.findUnique({
    where: { id },
    include: { reglements: true },
  });

  if (!existing) {
    throw new NotFoundError('Facture');
  }

  if (existing.reglements.length > 0) {
    throw new AppError('Impossible de supprimer une facture avec des règlements', 400);
  }

  await prisma.facture.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Facture supprimée avec succès',
  });
};

export const getFacturePDF = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const facture = await prisma.facture.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  if (!facture) {
    throw new NotFoundError('Facture');
  }

  const pdfBuffer = await generateFacturePDF({
    numero: facture.numero,
    date: facture.dateFacture,
    dateEcheance: facture.dateEcheance,
    client: facture.client,
    lignes: facture.lignes.map((l: any) => ({
      designation: l.designation,
      quantite: Number(l.quantite),
      prixUnitaireHT: Number(l.prixUnitaireHT),
      tauxTVA: Number(l.tauxTVA),
      montantHT: Number(l.montantHT),
    })),
    totalHT: Number(facture.totalHT),
    totalTVA: Number(facture.totalTVA),
    totalTTC: Number(facture.totalTTC),
    notes: facture.notes,
    mentionsLegales: facture.mentionsLegales,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${facture.numero}.pdf"`);
  res.send(pdfBuffer);
};

export const envoyerFactureEmail = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { to } = req.body;

  const facture = await prisma.facture.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: { include: { article: true } },
    },
  });

  if (!facture) {
    throw new NotFoundError('Facture');
  }

  const email = to || facture.client.email;
  if (!email) {
    throw new AppError('Aucune adresse email disponible', 400);
  }

  const pdfBuffer = await generateFacturePDF({
    numero: facture.numero,
    date: facture.dateFacture,
    dateEcheance: facture.dateEcheance,
    client: facture.client,
    lignes: facture.lignes.map((l: any) => ({
      designation: l.designation,
      quantite: Number(l.quantite),
      prixUnitaireHT: Number(l.prixUnitaireHT),
      tauxTVA: Number(l.tauxTVA),
      montantHT: Number(l.montantHT),
    })),
    totalHT: Number(facture.totalHT),
    totalTVA: Number(facture.totalTVA),
    totalTTC: Number(facture.totalTTC),
    notes: facture.notes,
    mentionsLegales: facture.mentionsLegales,
  });

  const success = await sendFactureEmail(
    email,
    facture.numero,
    facture.client.raisonSociale,
    Number(facture.totalTTC),
    facture.dateEcheance,
    pdfBuffer
  );

  res.json({
    success,
    message: success ? 'Facture envoyée par email avec succès' : 'Erreur lors de l\'envoi de l\'email',
  });
};

export const getFacturesImpayees = async (req: Request, res: Response): Promise<void> => {
  const factures = await prisma.facture.findMany({
    where: {
      statut: { in: ['EMISE', 'PARTIELLEMENT_PAYEE', 'IMPAYEE'] },
    },
    include: {
      client: { select: { id: true, raisonSociale: true } },
    },
    orderBy: { dateEcheance: 'asc' },
  });

  res.json({
    success: true,
    data: factures,
  });
};

export const getFactureStats = async (req: Request, res: Response): Promise<void> => {
  const today = new Date();
  
  // Compter les factures par statut
  const [totalFactures, totalEmises, totalPayees, totalEnRetard] = await Promise.all([
    prisma.facture.count(),
    prisma.facture.count({ where: { statut: 'EMISE' } }),
    prisma.facture.count({ where: { statut: 'PAYEE' } }),
    prisma.facture.count({
      where: {
        statut: { in: ['EMISE', 'PARTIELLEMENT_PAYEE', 'IMPAYEE'] },
        dateEcheance: { lt: today },
      },
    }),
  ]);

  // Calculer les montants
  const factures = await prisma.facture.findMany({
    select: {
      totalTTC: true,
      soldeRestant: true,
      statut: true,
    },
  });

  const montantTotalDu = factures.reduce((sum, f) => sum + Number(f.totalTTC), 0);
  const montantTotalRestant = factures.reduce((sum, f) => sum + Number(f.soldeRestant || 0), 0);
  const montantTotalPaye = montantTotalDu - montantTotalRestant;

  res.json({
    success: true,
    data: {
      totalFactures,
      totalEmises,
      totalPayees,
      totalEnRetard,
      montantTotalDu,
      montantTotalPaye,
      montantTotalRestant,
    },
  });
};
