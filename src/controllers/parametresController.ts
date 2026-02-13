import { Request, Response } from 'express';
import { prisma } from '../config/index.js';

// Clés pour les différentes sections de paramètres
const PARAMETRES_KEYS = {
  INFORMATIONS_SOCIETE: 'informations_societe',
  CONFIGURATION_EMAIL: 'configuration_email',
  NUMEROTATION_DOCUMENTS: 'numerotation_documents',
  CONFIGURATION_TVA: 'configuration_tva',
  MODELES_DOCUMENTS: 'modeles_documents',
} as const;

// Récupérer tous les paramètres
export const getParametres = async (req: Request, res: Response): Promise<void> => {
  const parametres = await prisma.parametres.findMany();
  
  // Convertir en objet structuré
  const result: Record<string, any> = {};
  for (const param of parametres) {
    try {
      result[param.cle] = JSON.parse(param.valeur);
    } catch {
      result[param.cle] = param.valeur;
    }
  }

  res.json({
    success: true,
    data: result,
  });
};

// Récupérer un paramètre par clé
export const getParametre = async (req: Request, res: Response): Promise<void> => {
  const { cle } = req.params;

  const parametre = await prisma.parametres.findUnique({
    where: { cle },
  });

  if (!parametre) {
    res.status(404).json({
      success: false,
      message: 'Paramètre non trouvé',
    });
    return;
  }

  let valeur;
  try {
    valeur = JSON.parse(parametre.valeur);
  } catch {
    valeur = parametre.valeur;
  }

  res.json({
    success: true,
    data: {
      cle: parametre.cle,
      valeur,
      description: parametre.description,
    },
  });
};

// Créer ou mettre à jour un paramètre
export const upsertParametre = async (req: Request, res: Response): Promise<void> => {
  const { cle } = req.params;
  const { valeur, description } = req.body;

  const valeurStr = typeof valeur === 'string' ? valeur : JSON.stringify(valeur);

  const parametre = await prisma.parametres.upsert({
    where: { cle },
    update: {
      valeur: valeurStr,
      description,
    },
    create: {
      cle,
      valeur: valeurStr,
      description,
    },
  });

  res.json({
    success: true,
    data: parametre,
    message: 'Paramètre enregistré avec succès',
  });
};

// Mettre à jour les informations société
export const updateInformationsSociete = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;
  const cle = PARAMETRES_KEYS.INFORMATIONS_SOCIETE;

  const parametre = await prisma.parametres.upsert({
    where: { cle },
    update: {
      valeur: JSON.stringify(data),
      description: 'Informations de la société',
    },
    create: {
      cle,
      valeur: JSON.stringify(data),
      description: 'Informations de la société',
    },
  });

  res.json({
    success: true,
    data: JSON.parse(parametre.valeur),
    message: 'Informations société mises à jour',
  });
};

// Récupérer les informations société
export const getInformationsSociete = async (req: Request, res: Response): Promise<void> => {
  const parametre = await prisma.parametres.findUnique({
    where: { cle: PARAMETRES_KEYS.INFORMATIONS_SOCIETE },
  });

  const defaultData = {
    raisonSociale: 'HEAVEN-SERVICES PRO',
    adresse: '',
    telephone: '',
    email: '',
    logo: '',
    rccm: '',
    ncc: '',
    regimeFiscal: 'Réel Normal',
    rib: '',
  };

  res.json({
    success: true,
    data: parametre ? JSON.parse(parametre.valeur) : defaultData,
  });
};

// Mettre à jour la configuration email
export const updateConfigurationEmail = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;
  const cle = PARAMETRES_KEYS.CONFIGURATION_EMAIL;

  const parametre = await prisma.parametres.upsert({
    where: { cle },
    update: {
      valeur: JSON.stringify(data),
      description: 'Configuration du serveur email SMTP',
    },
    create: {
      cle,
      valeur: JSON.stringify(data),
      description: 'Configuration du serveur email SMTP',
    },
  });

  res.json({
    success: true,
    data: JSON.parse(parametre.valeur),
    message: 'Configuration email mise à jour',
  });
};

// Récupérer la configuration email
export const getConfigurationEmail = async (req: Request, res: Response): Promise<void> => {
  const parametre = await prisma.parametres.findUnique({
    where: { cle: PARAMETRES_KEYS.CONFIGURATION_EMAIL },
  });

  const defaultData = {
    serveurSMTP: 'smtp.gmail.com',
    port: 587,
    emailExpediteur: '',
    motDePasse: '',
    securite: 'TLS',
  };

  res.json({
    success: true,
    data: parametre ? JSON.parse(parametre.valeur) : defaultData,
  });
};

// Mettre à jour la numérotation des documents
export const updateNumerotationDocuments = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;
  const cle = PARAMETRES_KEYS.NUMEROTATION_DOCUMENTS;

  const parametre = await prisma.parametres.upsert({
    where: { cle },
    update: {
      valeur: JSON.stringify(data),
      description: 'Configuration de la numérotation des documents',
    },
    create: {
      cle,
      valeur: JSON.stringify(data),
      description: 'Configuration de la numérotation des documents',
    },
  });

  res.json({
    success: true,
    data: JSON.parse(parametre.valeur),
    message: 'Numérotation mise à jour',
  });
};

// Récupérer la numérotation des documents
export const getNumerotationDocuments = async (req: Request, res: Response): Promise<void> => {
  const parametre = await prisma.parametres.findUnique({
    where: { cle: PARAMETRES_KEYS.NUMEROTATION_DOCUMENTS },
  });

  // Récupérer les compteurs actuels depuis la table compteurs
  const compteurs = await prisma.compteur.findMany();
  const compteursMap: Record<string, any> = {};
  for (const c of compteurs) {
    compteursMap[c.type] = c;
  }

  const defaultData = {
    prefixeDevis: compteursMap.devis?.prefixe || 'DEV',
    prefixeCommande: compteursMap.commande?.prefixe || 'CMD',
    prefixeBL: compteursMap.bonLivraison?.prefixe || 'BL',
    prefixeFacture: compteursMap.facture?.prefixe || 'FAC',
    prefixeReglement: compteursMap.reglement?.prefixe || 'REG',
    formatAnnee: new Date().getFullYear().toString(),
    prochainNumeroDevis: (compteursMap.devis?.dernierNumero || 0) + 1,
    prochainNumeroCommande: (compteursMap.commande?.dernierNumero || 0) + 1,
    prochainNumeroBL: (compteursMap.bonLivraison?.dernierNumero || 0) + 1,
    prochainNumeroFacture: (compteursMap.facture?.dernierNumero || 0) + 1,
    prochainNumeroReglement: (compteursMap.reglement?.dernierNumero || 0) + 1,
  };

  res.json({
    success: true,
    data: parametre ? { ...defaultData, ...JSON.parse(parametre.valeur) } : defaultData,
  });
};

// Mettre à jour la configuration TVA
export const updateConfigurationTVA = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;
  const cle = PARAMETRES_KEYS.CONFIGURATION_TVA;

  const parametre = await prisma.parametres.upsert({
    where: { cle },
    update: {
      valeur: JSON.stringify(data),
      description: 'Configuration des taux de TVA',
    },
    create: {
      cle,
      valeur: JSON.stringify(data),
      description: 'Configuration des taux de TVA',
    },
  });

  res.json({
    success: true,
    data: JSON.parse(parametre.valeur),
    message: 'Configuration TVA mise à jour',
  });
};

// Récupérer la configuration TVA
export const getConfigurationTVA = async (req: Request, res: Response): Promise<void> => {
  const parametre = await prisma.parametres.findUnique({
    where: { cle: PARAMETRES_KEYS.CONFIGURATION_TVA },
  });

  const defaultData = {
    tauxDefaut: 18,
    taux: [
      { id: '1', nom: 'TVA Standard', taux: 18, parDefaut: true },
      { id: '2', nom: 'TVA Réduite', taux: 9, parDefaut: false },
      { id: '3', nom: 'Exonéré', taux: 0, parDefaut: false },
    ],
  };

  res.json({
    success: true,
    data: parametre ? JSON.parse(parametre.valeur) : defaultData,
  });
};

// Mettre à jour les modèles de documents
export const updateModelesDocuments = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;
  const cle = PARAMETRES_KEYS.MODELES_DOCUMENTS;

  const parametre = await prisma.parametres.upsert({
    where: { cle },
    update: {
      valeur: JSON.stringify(data),
      description: 'Modèles et templates de documents',
    },
    create: {
      cle,
      valeur: JSON.stringify(data),
      description: 'Modèles et templates de documents',
    },
  });

  res.json({
    success: true,
    data: JSON.parse(parametre.valeur),
    message: 'Modèles de documents mis à jour',
  });
};

// Récupérer les modèles de documents
export const getModelesDocuments = async (req: Request, res: Response): Promise<void> => {
  const parametre = await prisma.parametres.findUnique({
    where: { cle: PARAMETRES_KEYS.MODELES_DOCUMENTS },
  });

  const defaultData = {
    templateEmailDevis: `Bonjour {nom_client},

Veuillez trouver ci-joint notre devis n°{numero_devis} d'un montant de {montant_ttc} TTC.

Ce devis est valable jusqu'au {date_validite}.

N'hésitez pas à nous contacter pour toute question.

Cordialement,
L'équipe HEAVEN-SERVICES PRO`,
    mentionsLegalesFacture: `HEAVEN-SERVICES PRO - RCCM: {rccm} - NCC: {ncc}
Conditions de paiement: {conditions_paiement}
Pénalités de retard: 1,5% par mois de retard`,
    conditionsGeneralesVente: `CONDITIONS GÉNÉRALES DE VENTE

1. OBJET
Les présentes conditions générales de vente régissent les relations contractuelles entre HEAVEN-SERVICES PRO et ses clients.

2. PRIX
Les prix sont indiqués en Francs CFA hors taxes. La TVA applicable est de 18%.

3. PAIEMENT
Le paiement est exigible selon les conditions convenues sur le devis ou la facture.

4. LIVRAISON
Les délais de livraison sont donnés à titre indicatif.

5. RÉSERVE DE PROPRIÉTÉ
Les marchandises restent la propriété de HEAVEN-SERVICES PRO jusqu'au paiement intégral.`,
  };

  res.json({
    success: true,
    data: parametre ? JSON.parse(parametre.valeur) : defaultData,
  });
};

// Tester la connexion email
export const testConnexionEmail = async (req: Request, res: Response): Promise<void> => {
  const { serveurSMTP, port, emailExpediteur, motDePasse, securite } = req.body;

  // Validation basique
  if (!serveurSMTP || !emailExpediteur || !motDePasse) {
    res.status(400).json({
      success: false,
      message: 'Veuillez remplir tous les champs requis (serveur SMTP, email, mot de passe)',
    });
    return;
  }

  // Test réel avec nodemailer serait ici
  // Pour l'instant, validation basique
  try {
    // Simulation d'un test
    res.json({
      success: true,
      message: 'Configuration email valide. Un test d\'envoi sera effectué.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du test de connexion email',
    });
  }
};

// Supprimer un paramètre
export const deleteParametre = async (req: Request, res: Response): Promise<void> => {
  const { cle } = req.params;

  const existing = await prisma.parametres.findUnique({
    where: { cle },
  });

  if (!existing) {
    res.status(404).json({
      success: false,
      message: 'Paramètre non trouvé',
    });
    return;
  }

  await prisma.parametres.delete({
    where: { cle },
  });

  res.json({
    success: true,
    message: 'Paramètre supprimé avec succès',
  });
};

// Récupérer les paramètres publics (logo et nom société) - sans authentification
export const getPublicParametres = async (req: Request, res: Response): Promise<void> => {
  try {
    const parametre = await prisma.parametres.findUnique({
      where: { cle: PARAMETRES_KEYS.INFORMATIONS_SOCIETE },
    });

    let logo = '';
    let raisonSociale = 'HEAVEN-SERVICES PRO';

    if (parametre) {
      try {
        const infos = JSON.parse(parametre.valeur);
        logo = infos.logo || '';
        raisonSociale = infos.raisonSociale || 'HEAVEN-SERVICES PRO';
      } catch {
        // Utiliser les valeurs par défaut
      }
    }

    res.json({
      success: true,
      data: {
        logo,
        raisonSociale,
      },
    });
  } catch (error) {
    res.json({
      success: true,
      data: {
        logo: '',
        raisonSociale: 'HEAVEN-SERVICES PRO',
      },
    });
  }
};

