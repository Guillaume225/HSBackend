import { prisma } from '../config/index.js';

type DocumentType = 'devis' | 'commande' | 'bonLivraison' | 'facture' | 'reglement' | 'factureFournisseur' | 'reglementFournisseur';

const prefixMap: Record<DocumentType, string> = {
  devis: 'DEV',
  commande: 'CMD',
  bonLivraison: 'BL',
  facture: 'FAC',
  reglement: 'REG',
  factureFournisseur: 'FF',
  reglementFournisseur: 'RF',
};

export const generateDocumentNumber = async (type: DocumentType): Promise<string> => {
  const currentYear = new Date().getFullYear();
  const prefix = prefixMap[type];

  // Chercher le compteur existant
  const existingCompteur = await prisma.compteur.findUnique({
    where: { type },
  });

  let nouveauNumero: number;

  if (!existingCompteur) {
    // Créer le compteur s'il n'existe pas
    await prisma.compteur.create({
      data: {
        type,
        prefixe: prefix,
        annee: currentYear,
        dernierNumero: 1,
      },
    });
    nouveauNumero = 1;
  } else if (existingCompteur.annee !== currentYear) {
    // Réinitialiser le compteur si l'année a changé
    await prisma.compteur.update({
      where: { type },
      data: {
        annee: currentYear,
        dernierNumero: 1,
      },
    });
    nouveauNumero = 1;
  } else {
    // Incrémenter le compteur
    const updated = await prisma.compteur.update({
      where: { type },
      data: {
        dernierNumero: { increment: 1 },
      },
    });
    nouveauNumero = updated.dernierNumero;
  }

  const numero = String(nouveauNumero).padStart(4, '0');
  return `${prefix}-${currentYear}-${numero}`;
};

export const generateClientCode = async (): Promise<string> => {
  const count = await prisma.client.count();
  return `CLI-${String(count + 1).padStart(5, '0')}`;
};

export const generateFournisseurCode = async (): Promise<string> => {
  const count = await prisma.fournisseur.count();
  return `FOU-${String(count + 1).padStart(5, '0')}`;
};

export const generateArticleCode = async (): Promise<string> => {
  const count = await prisma.article.count();
  return `ART-${String(count + 1).padStart(5, '0')}`;
};
