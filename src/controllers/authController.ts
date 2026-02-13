import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma, env } from '../config/index.js';
import { AppError, UnauthorizedError } from '../middlewares/index.js';
import { LoginInput, RegisterInput } from '../utils/index.js';
import { JwtPayload } from '../middlewares/auth.js';

const generateTokens = (user: { id: string; email: string; role: string }) => {
  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessOptions: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as any,
  };

  const refreshOptions: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
  };

  const accessToken = jwt.sign(payload, env.JWT_SECRET, accessOptions);
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, refreshOptions);

  return { accessToken, refreshToken };
};

interface UserLoginResult {
  id: string;
  email: string;
  password: string;
  nom: string;
  role: string;
  actif: boolean;
  mfaEnabled: boolean;
}

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as LoginInput;

  const users = await prisma.$queryRaw<UserLoginResult[]>`
    SELECT id, email, password, nom, role, actif, mfaEnabled FROM users WHERE email = ${email}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Email ou mot de passe incorrect');
  }

  const user = users[0];

  if (!user.actif) {
    throw new UnauthorizedError('Compte désactivé. Contactez l\'administrateur.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new UnauthorizedError('Email ou mot de passe incorrect');
  }

  // Si MFA est activé, retourner une réponse spéciale demandant le code OTP
  if (user.mfaEnabled) {
    res.json({
      success: true,
      mfaRequired: true,
      data: {
        userId: user.id,
        message: 'Veuillez entrer votre code d\'authentification',
      },
    });
    return;
  }

  const { accessToken, refreshToken } = generateTokens(user);

  // Sauvegarder le refresh token
  await prisma.$executeRaw`
    UPDATE users SET refreshToken = ${refreshToken} WHERE id = ${user.id}
  `;

  res.json({
    success: true,
    mfaRequired: false,
    data: {
      user: {
        id: user.id,
        email: user.email,
        nom: user.nom,
        role: user.role,
      },
      accessToken,
      refreshToken,
    },
  });
};

export const register = async (req: Request, res: Response): Promise<void> => {
  const { email, password, nom, role } = req.body as RegisterInput;

  // Vérifier si l'email existe déjà
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new AppError('Un utilisateur avec cet email existe déjà', 409);
  }

  // Hasher le mot de passe
  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      nom,
      role: role || 'COMMERCIAL',
    },
    select: {
      id: true,
      email: true,
      nom: true,
      role: true,
      createdAt: true,
    },
  });

  const { accessToken, refreshToken } = generateTokens(user);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken },
  });

  res.status(201).json({
    success: true,
    data: {
      user,
      accessToken,
      refreshToken,
    },
  });
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw new UnauthorizedError('Refresh token requis');
  }

  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        role: true,
        actif: true,
        refreshToken: true,
      },
    });

    if (!user || !user.actif || user.refreshToken !== token) {
      throw new UnauthorizedError('Refresh token invalide');
    }

    const tokens = generateTokens(user);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    res.json({
      success: true,
      data: tokens,
    });
  } catch (error) {
    throw new UnauthorizedError('Refresh token invalide ou expiré');
  }
};

export const getMe = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.userId;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      nom: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  res.json({
    success: true,
    data: user,
  });
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.userId;

  await prisma.user.update({
    where: { id: userId },
    data: { refreshToken: null },
  });

  res.json({
    success: true,
    message: 'Déconnexion réussie',
  });
};

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.userId;
  const { currentPassword, newPassword } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });

  if (!user) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
  if (!isPasswordValid) {
    throw new UnauthorizedError('Mot de passe actuel incorrect');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  res.json({
    success: true,
    message: 'Mot de passe modifié avec succès',
  });
};
