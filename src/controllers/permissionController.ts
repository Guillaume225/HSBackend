import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { UnauthorizedError, AppError } from '../middlewares/index.js';

// Types pour les permissions
export interface ModulePermissions {
  read: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
}

export interface UserPermissions {
  dashboard: { read: boolean };
  clients: ModulePermissions;
  fournisseurs: ModulePermissions;
  articles: ModulePermissions;
  devis: ModulePermissions;
  commandes: ModulePermissions;
  bonsLivraison: ModulePermissions;
  factures: ModulePermissions;
  facturesFournisseurs: ModulePermissions;
  reglements: ModulePermissions;
  reglementsFournisseurs: ModulePermissions;
  creances: { read: boolean };
  // Paramètres - Sous-sections détaillées
  parametresSociete: { read: boolean; update: boolean };
  parametresEmail: { read: boolean; update: boolean };
  parametresDatabase: { read: boolean; update: boolean };
  parametresNumerotation: { read: boolean; update: boolean };
  parametresTva: ModulePermissions;
  parametresModeles: { read: boolean; update: boolean };
  parametresSecurite: { read: boolean; update: boolean };
  utilisateurs: ModulePermissions;
  habilitations: { read: boolean; update: boolean };
}

// Permissions par défaut selon le rôle
export const getDefaultPermissions = (role: string): UserPermissions => {
  const fullAccess: ModulePermissions = { read: true, create: true, update: true, delete: true };
  const readOnly: ModulePermissions = { read: true, create: false, update: false, delete: false };
  const noAccess: ModulePermissions = { read: false, create: false, update: false, delete: false };
  const fullParamAccess = { read: true, update: true };
  const readOnlyParam = { read: true, update: false };
  const noParamAccess = { read: false, update: false };

  switch (role) {
    case 'ADMIN':
      return {
        dashboard: { read: true },
        clients: fullAccess,
        fournisseurs: fullAccess,
        articles: fullAccess,
        devis: fullAccess,
        commandes: fullAccess,
        bonsLivraison: fullAccess,
        factures: fullAccess,
        facturesFournisseurs: fullAccess,
        reglements: fullAccess,
        reglementsFournisseurs: fullAccess,
        creances: { read: true },
        parametresSociete: fullParamAccess,
        parametresEmail: fullParamAccess,
        parametresDatabase: fullParamAccess,
        parametresNumerotation: fullParamAccess,
        parametresTva: fullAccess,
        parametresModeles: fullParamAccess,
        parametresSecurite: fullParamAccess,
        utilisateurs: fullAccess,
        habilitations: fullParamAccess,
      };
    case 'COMPTABLE':
      return {
        dashboard: { read: true },
        clients: readOnly,
        fournisseurs: readOnly,
        articles: readOnly,
        devis: readOnly,
        commandes: readOnly,
        bonsLivraison: readOnly,
        factures: fullAccess,
        facturesFournisseurs: fullAccess,
        reglements: fullAccess,
        reglementsFournisseurs: fullAccess,
        creances: { read: true },
        parametresSociete: readOnlyParam,
        parametresEmail: noParamAccess,
        parametresDatabase: noParamAccess,
        parametresNumerotation: readOnlyParam,
        parametresTva: readOnly,
        parametresModeles: readOnlyParam,
        parametresSecurite: readOnlyParam,
        utilisateurs: noAccess,
        habilitations: noParamAccess,
      };
    case 'COMMERCIAL':
    default:
      return {
        dashboard: { read: true },
        clients: fullAccess,
        fournisseurs: readOnly,
        articles: readOnly,
        devis: fullAccess,
        commandes: fullAccess,
        bonsLivraison: fullAccess,
        factures: { read: true, create: true, update: false, delete: false },
        facturesFournisseurs: noAccess,
        reglements: readOnly,
        reglementsFournisseurs: noAccess,
        creances: { read: true },
        parametresSociete: readOnlyParam,
        parametresEmail: noParamAccess,
        parametresDatabase: noParamAccess,
        parametresNumerotation: readOnlyParam,
        parametresTva: readOnly,
        parametresModeles: readOnlyParam,
        parametresSecurite: readOnlyParam,
        utilisateurs: noAccess,
        habilitations: noParamAccess,
      };
  }
};

// Liste des modules disponibles pour l'interface
export const MODULES_LIST = [
  { key: 'dashboard', label: 'Tableau de bord', actions: ['read'], category: 'general' },
  { key: 'clients', label: 'Clients', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'fournisseurs', label: 'Fournisseurs', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'articles', label: 'Articles', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'devis', label: 'Devis', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'commandes', label: 'Commandes', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'bonsLivraison', label: 'Bons de livraison', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'factures', label: 'Factures clients', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'facturesFournisseurs', label: 'Factures fournisseurs', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'reglements', label: 'Règlements clients', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'reglementsFournisseurs', label: 'Règlements fournisseurs', actions: ['read', 'create', 'update', 'delete'], category: 'general' },
  { key: 'creances', label: 'Créances/Dettes', actions: ['read'], category: 'general' },
  // Paramètres - Sous-sections détaillées
  { key: 'parametresSociete', label: 'Informations société', actions: ['read', 'update'], category: 'parametres' },
  { key: 'parametresEmail', label: 'Configuration email', actions: ['read', 'update'], category: 'parametres' },
  { key: 'parametresDatabase', label: 'Base de données', actions: ['read', 'update'], category: 'parametres' },
  { key: 'parametresNumerotation', label: 'Numérotation documents', actions: ['read', 'update'], category: 'parametres' },
  { key: 'parametresTva', label: 'Configuration TVA', actions: ['read', 'create', 'update', 'delete'], category: 'parametres' },
  { key: 'parametresModeles', label: 'Modèles documents', actions: ['read', 'update'], category: 'parametres' },
  { key: 'parametresSecurite', label: 'Sécurité (MFA)', actions: ['read', 'update'], category: 'parametres' },
  { key: 'utilisateurs', label: 'Gestion utilisateurs', actions: ['read', 'create', 'update', 'delete'], category: 'parametres' },
  { key: 'habilitations', label: 'Habilitations', actions: ['read', 'update'], category: 'parametres' },
];

// Interface pour les résultats SQL
interface UserResult {
  id: string;
  email: string;
  nom: string;
  role: string;
  permissions: string | null;
}

// Récupérer les permissions d'un utilisateur
export const getUserPermissions = async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;
  const currentUserId = (req as any).user?.userId;
  const currentUserRole = (req as any).user?.role;

  // Seul un admin peut voir les permissions des autres
  if (currentUserRole !== 'ADMIN' && userId !== currentUserId) {
    throw new UnauthorizedError('Accès non autorisé');
  }

  const users = await prisma.$queryRaw<UserResult[]>`
    SELECT id, email, nom, role, permissions FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const user = users[0];
  let permissions: UserPermissions;

  if (user.permissions) {
    try {
      permissions = JSON.parse(user.permissions);
    } catch {
      permissions = getDefaultPermissions(user.role);
    }
  } else {
    permissions = getDefaultPermissions(user.role);
  }

  res.json({
    success: true,
    data: {
      userId: user.id,
      email: user.email,
      nom: user.nom,
      role: user.role,
      permissions,
    },
  });
};

// Récupérer les permissions de l'utilisateur courant
export const getMyPermissions = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.userId;

  if (!userId) {
    throw new UnauthorizedError('Utilisateur non authentifié');
  }

  const users = await prisma.$queryRaw<UserResult[]>`
    SELECT id, email, nom, role, permissions FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  const user = users[0];
  let permissions: UserPermissions;

  if (user.permissions) {
    try {
      permissions = JSON.parse(user.permissions);
    } catch {
      permissions = getDefaultPermissions(user.role);
    }
  } else {
    permissions = getDefaultPermissions(user.role);
  }

  res.json({
    success: true,
    data: {
      userId: user.id,
      email: user.email,
      nom: user.nom,
      role: user.role,
      permissions,
    },
  });
};

// Mettre à jour les permissions d'un utilisateur (admin seulement)
export const updateUserPermissions = async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { permissions } = req.body;
  const currentUserRole = (req as any).user?.role;

  if (currentUserRole !== 'ADMIN') {
    throw new UnauthorizedError('Seul un administrateur peut modifier les permissions');
  }

  if (!permissions || typeof permissions !== 'object') {
    throw new AppError('Permissions invalides', 400);
  }

  // Vérifier que l'utilisateur existe
  const users = await prisma.$queryRaw<UserResult[]>`
    SELECT id FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  // Sérialiser les permissions en JSON
  const permissionsJson = JSON.stringify(permissions);

  // Mettre à jour les permissions
  await prisma.$executeRaw`
    UPDATE users SET permissions = ${permissionsJson}, updatedAt = GETDATE() WHERE id = ${userId}
  `;

  res.json({
    success: true,
    message: 'Permissions mises à jour avec succès',
    data: { userId, permissions },
  });
};

// Réinitialiser les permissions d'un utilisateur aux valeurs par défaut de son rôle
export const resetUserPermissions = async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;
  const currentUserRole = (req as any).user?.role;

  if (currentUserRole !== 'ADMIN') {
    throw new UnauthorizedError('Seul un administrateur peut réinitialiser les permissions');
  }

  // Récupérer le rôle de l'utilisateur
  const users = await prisma.$queryRaw<UserResult[]>`
    SELECT id, role FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const user = users[0];
  const defaultPermissions = getDefaultPermissions(user.role);
  const permissionsJson = JSON.stringify(defaultPermissions);

  // Mettre à jour avec les permissions par défaut
  await prisma.$executeRaw`
    UPDATE users SET permissions = ${permissionsJson}, updatedAt = GETDATE() WHERE id = ${userId}
  `;

  res.json({
    success: true,
    message: 'Permissions réinitialisées aux valeurs par défaut',
    data: { userId, permissions: defaultPermissions },
  });
};

// Récupérer la liste des modules pour l'interface
export const getModulesList = async (req: Request, res: Response): Promise<void> => {
  res.json({
    success: true,
    data: MODULES_LIST,
  });
};
