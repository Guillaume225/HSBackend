import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError, ValidationError, ConflictError } from '../middlewares/index.js';
import bcrypt from 'bcryptjs';

// Récupérer tous les utilisateurs
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      nom: true,
      role: true,
      actif: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    success: true,
    data: users,
  });
};

// Récupérer un utilisateur par ID
export const getUser = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      nom: true,
      role: true,
      actif: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new NotFoundError('Utilisateur');
  }

  res.json({
    success: true,
    data: user,
  });
};

// Créer un utilisateur
export const createUser = async (req: Request, res: Response): Promise<void> => {
  const { email, password, nom, role, actif } = req.body;

  // Validation
  if (!email || !password || !nom) {
    throw new ValidationError('Email, mot de passe et nom sont requis');
  }

  // Vérifier si l'email existe déjà
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ConflictError('Un utilisateur avec cet email existe déjà');
  }

  // Hasher le mot de passe
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      nom,
      role: role?.toUpperCase() || 'COMMERCIAL',
      actif: actif !== undefined ? actif : true,
    },
    select: {
      id: true,
      email: true,
      nom: true,
      role: true,
      actif: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.status(201).json({
    success: true,
    data: user,
    message: 'Utilisateur créé avec succès',
  });
};

// Mettre à jour un utilisateur
export const updateUser = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { email, password, nom, role, actif } = req.body;

  // Vérifier si l'utilisateur existe
  const existingUser = await prisma.user.findUnique({
    where: { id },
  });

  if (!existingUser) {
    throw new NotFoundError('Utilisateur');
  }

  // Si changement d'email, vérifier qu'il n'est pas déjà utilisé
  if (email && email !== existingUser.email) {
    const emailTaken = await prisma.user.findUnique({
      where: { email },
    });
    if (emailTaken) {
      throw new ConflictError('Cet email est déjà utilisé par un autre utilisateur');
    }
  }

  // Préparer les données de mise à jour
  const updateData: any = {};
  if (email) updateData.email = email;
  if (nom) updateData.nom = nom;
  if (role) updateData.role = role.toUpperCase();
  if (actif !== undefined) updateData.actif = actif;
  if (password) {
    updateData.password = await bcrypt.hash(password, 10);
  }

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      email: true,
      nom: true,
      role: true,
      actif: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.json({
    success: true,
    data: user,
    message: 'Utilisateur mis à jour avec succès',
  });
};

// Supprimer un utilisateur
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  // Vérifier si l'utilisateur existe
  const existingUser = await prisma.user.findUnique({
    where: { id },
  });

  if (!existingUser) {
    throw new NotFoundError('Utilisateur');
  }

  // Vérifier que ce n'est pas le dernier admin
  if (existingUser.role === 'ADMIN') {
    const adminCount = await prisma.user.count({
      where: { role: 'ADMIN' },
    });
    if (adminCount <= 1) {
      throw new ValidationError('Impossible de supprimer le dernier administrateur');
    }
  }

  await prisma.user.delete({
    where: { id },
  });

  res.json({
    success: true,
    message: 'Utilisateur supprimé avec succès',
  });
};

// Changer le statut actif/inactif
export const toggleUserStatus = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existingUser = await prisma.user.findUnique({
    where: { id },
  });

  if (!existingUser) {
    throw new NotFoundError('Utilisateur');
  }

  const user = await prisma.user.update({
    where: { id },
    data: { actif: !existingUser.actif },
    select: {
      id: true,
      email: true,
      nom: true,
      role: true,
      actif: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.json({
    success: true,
    data: user,
    message: `Utilisateur ${user.actif ? 'activé' : 'désactivé'} avec succès`,
  });
};
