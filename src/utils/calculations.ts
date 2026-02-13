import { Decimal } from '@prisma/client/runtime/library';

interface LigneCalcul {
  quantite: number | Decimal;
  prixUnitaireHT: number | Decimal;
  tauxTVA: number | Decimal;
}

interface ResultatCalculLigne {
  montantHT: number;
  montantTVA: number;
  montantTTC: number;
}

interface ResultatCalculTotal {
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
}

export const calculerLigne = (ligne: LigneCalcul): ResultatCalculLigne => {
  const quantite = Number(ligne.quantite);
  const prixHT = Number(ligne.prixUnitaireHT);
  const tva = Number(ligne.tauxTVA);

  const montantHT = Math.round(quantite * prixHT * 100) / 100;
  const montantTVA = Math.round(montantHT * tva / 100 * 100) / 100;
  const montantTTC = Math.round((montantHT + montantTVA) * 100) / 100;

  return { montantHT, montantTVA, montantTTC };
};

export const calculerTotaux = (lignes: ResultatCalculLigne[]): ResultatCalculTotal => {
  const totalHT = lignes.reduce((sum, l) => sum + l.montantHT, 0);
  const totalTVA = lignes.reduce((sum, l) => sum + l.montantTVA, 0);
  const totalTTC = lignes.reduce((sum, l) => sum + l.montantTTC, 0);

  return {
    totalHT: Math.round(totalHT * 100) / 100,
    totalTVA: Math.round(totalTVA * 100) / 100,
    totalTTC: Math.round(totalTTC * 100) / 100,
  };
};

export const calculerSoldeFacture = (totalTTC: number, montantPaye: number): number => {
  return Math.round((totalTTC - montantPaye) * 100) / 100;
};

export const determinerStatutFacture = (totalTTC: number, montantPaye: number): 'PAYEE' | 'PARTIELLEMENT_PAYEE' | 'EMISE' => {
  if (montantPaye >= totalTTC) return 'PAYEE';
  if (montantPaye > 0) return 'PARTIELLEMENT_PAYEE';
  return 'EMISE';
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF',
    minimumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
};
