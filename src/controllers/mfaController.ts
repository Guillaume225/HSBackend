import { Request, Response } from 'express';
import * as QRCode from 'qrcode';
import crypto from 'crypto';
import { prisma } from '../config/index.js';
import { UnauthorizedError, AppError } from '../middlewares/index.js';

// Nom de l'application pour Google Authenticator
const APP_NAME = 'HEAVEN-SERVICES';

// Générer un secret aléatoire compatible TOTP (base32 proper encoding)
const generateSecret = (): string => {
  // Générer 20 octets aléatoires (160 bits = 32 caractères base32)
  const buffer = crypto.randomBytes(20);
  const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  
  // Convertir les octets en bits
  let bits = '';
  for (let i = 0; i < buffer.length; i++) {
    bits += buffer[i].toString(2).padStart(8, '0');
  }
  
  // Convertir les bits en caractères base32 (5 bits par caractère)
  let secret = '';
  for (let i = 0; i < bits.length; i += 5) {
    const chunk = bits.substring(i, i + 5).padEnd(5, '0');
    const index = parseInt(chunk, 2);
    secret += base32Chars[index];
  }
  
  return secret;
};

// Type pour les résultats SQL bruts
interface UserMfaResult {
  id: string;
  email: string;
  nom: string;
  role: string;
  mfaEnabled: boolean;
  mfaSecret: string | null;
  mfaBackupCodes: string | null;
}

// Générer un secret MFA et le QR code
export const generateMfaSecret = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.userId;
  
  if (!userId) {
    throw new UnauthorizedError('Utilisateur non authentifié');
  }

  const users = await prisma.$queryRaw<UserMfaResult[]>`
    SELECT id, email, nom, mfaEnabled FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  const user = users[0];

  // Générer un nouveau secret
  const secret = generateSecret();

  // Créer l'URL otpauth pour Google Authenticator
  const otpauthUrl = `otpauth://totp/${APP_NAME}:${encodeURIComponent(user.email)}?secret=${secret}&issuer=${APP_NAME}&algorithm=SHA1&digits=6&period=30`;

  // Générer le QR code en base64
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

  // Sauvegarder temporairement le secret (non activé)
  await prisma.$executeRaw`
    UPDATE users SET mfaSecret = ${secret} WHERE id = ${userId}
  `;

  res.json({
    success: true,
    data: {
      secret,
      qrCode: qrCodeDataUrl,
      otpauthUrl,
    },
  });
};

// Vérifier un code TOTP (implémentation manuelle compatible RFC 6238)
const verifyTotpCode = (secret: string, code: string): boolean => {
  try {
    // Convertir le secret base32 en buffer
    const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = '';
    for (const char of secret.toUpperCase()) {
      const val = base32Chars.indexOf(char);
      if (val === -1) continue;
      bits += val.toString(2).padStart(5, '0');
    }
    
    // S'assurer qu'on a un nombre de bits multiple de 8
    const validBits = bits.substring(0, Math.floor(bits.length / 8) * 8);
    const bytes: number[] = [];
    for (let i = 0; i < validBits.length; i += 8) {
      bytes.push(parseInt(validBits.substring(i, i + 8), 2));
    }
    const secretBuffer = Buffer.from(bytes);

    // Générer le code TOTP pour la fenêtre actuelle et les fenêtres adjacentes
    const windowSize = 2; // Tolérance de +/- 2 fenêtres (60 secondes)
    const timeStep = 30;
    const currentTime = Math.floor(Date.now() / 1000);

    console.log('TOTP Debug - Secret length:', secret.length, 'Buffer length:', secretBuffer.length);
    console.log('TOTP Debug - Code reçu:', code);

    for (let i = -windowSize; i <= windowSize; i++) {
      const counter = Math.floor((currentTime + i * timeStep) / timeStep);
      const counterBuffer = Buffer.alloc(8);
      counterBuffer.writeBigInt64BE(BigInt(counter), 0);

      const hmac = crypto.createHmac('sha1', secretBuffer);
      hmac.update(counterBuffer);
      const hash = hmac.digest();

      const offset = hash[hash.length - 1] & 0xf;
      const binary = 
        ((hash[offset] & 0x7f) << 24) |
        ((hash[offset + 1] & 0xff) << 16) |
        ((hash[offset + 2] & 0xff) << 8) |
        (hash[offset + 3] & 0xff);

      const otp = (binary % 1000000).toString().padStart(6, '0');
      console.log('TOTP Debug - Window', i, 'Generated OTP:', otp);

      if (otp === code) {
        return true;
      }
    }

    return false;
  } catch (error) {
    console.error('Erreur lors de la vérification TOTP:', error);
    return false;
  }
};

// Activer le MFA après vérification du code
export const enableMfa = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.userId;
  const { code } = req.body;

  if (!userId) {
    throw new UnauthorizedError('Utilisateur non authentifié');
  }

  if (!code || typeof code !== 'string') {
    throw new AppError('Code OTP requis', 400);
  }

  const users = await prisma.$queryRaw<UserMfaResult[]>`
    SELECT id, mfaSecret, mfaEnabled FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  const user = users[0];

  if (!user.mfaSecret) {
    throw new AppError('Veuillez d\'abord générer un secret MFA', 400);
  }

  // Vérifier le code OTP
  const isValid = verifyTotpCode(user.mfaSecret, code);

  if (!isValid) {
    throw new AppError('Code OTP invalide', 400);
  }

  // Générer des codes de secours
  const backupCodes = Array.from({ length: 8 }, () => 
    crypto.randomBytes(3).toString('hex').toUpperCase()
  );

  const backupCodesJson = JSON.stringify(backupCodes);

  // Activer le MFA
  await prisma.$executeRaw`
    UPDATE users SET mfaEnabled = 1, mfaBackupCodes = ${backupCodesJson} WHERE id = ${userId}
  `;

  res.json({
    success: true,
    message: 'Authentification à deux facteurs activée',
    data: {
      backupCodes,
    },
  });
};

// Désactiver le MFA
export const disableMfa = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.userId;
  const { code } = req.body;

  if (!userId) {
    throw new UnauthorizedError('Utilisateur non authentifié');
  }

  const users = await prisma.$queryRaw<UserMfaResult[]>`
    SELECT id, mfaSecret, mfaEnabled FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  const user = users[0];

  if (!user.mfaEnabled) {
    throw new AppError('Le MFA n\'est pas activé', 400);
  }

  // Vérifier le code OTP
  let isValid = false;
  
  if (user.mfaSecret) {
    isValid = verifyTotpCode(user.mfaSecret, code);
  }

  if (!isValid) {
    throw new AppError('Code OTP invalide', 400);
  }

  // Désactiver le MFA
  await prisma.$executeRaw`
    UPDATE users SET mfaEnabled = 0, mfaSecret = NULL, mfaBackupCodes = NULL WHERE id = ${userId}
  `;

  res.json({
    success: true,
    message: 'Authentification à deux facteurs désactivée',
  });
};

// Vérifier le code OTP lors de la connexion
export const verifyMfaCode = async (req: Request, res: Response): Promise<void> => {
  const { userId, code } = req.body;

  if (!userId || !code) {
    throw new AppError('userId et code requis', 400);
  }

  const users = await prisma.$queryRaw<UserMfaResult[]>`
    SELECT id, email, nom, role, mfaSecret, mfaEnabled, mfaBackupCodes FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  const user = users[0];

  if (!user.mfaEnabled || !user.mfaSecret) {
    throw new AppError('Le MFA n\'est pas activé pour cet utilisateur', 400);
  }

  // Vérifier le code OTP
  let isValid = verifyTotpCode(user.mfaSecret, code);

  // Si le code OTP n'est pas valide, vérifier les codes de secours
  if (!isValid && user.mfaBackupCodes) {
    try {
      const backupCodes: string[] = JSON.parse(user.mfaBackupCodes);
      const codeIndex = backupCodes.indexOf(code.toUpperCase());
      
      if (codeIndex !== -1) {
        isValid = true;
        // Supprimer le code de secours utilisé
        backupCodes.splice(codeIndex, 1);
        const newBackupCodes = JSON.stringify(backupCodes);
        await prisma.$executeRaw`
          UPDATE users SET mfaBackupCodes = ${newBackupCodes} WHERE id = ${userId}
        `;
      }
    } catch {
      // Ignorer les erreurs de parsing
    }
  }

  if (!isValid) {
    throw new UnauthorizedError('Code invalide');
  }

  // Générer les tokens
  const jwt = await import('jsonwebtoken');
  const { env } = await import('../config/index.js');

  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwt.default.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });
  const refreshToken = jwt.default.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN as any });

  // Sauvegarder le refresh token
  await prisma.$executeRaw`
    UPDATE users SET refreshToken = ${refreshToken} WHERE id = ${user.id}
  `;

  res.json({
    success: true,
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

// Obtenir le statut MFA de l'utilisateur
export const getMfaStatus = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.userId;

  if (!userId) {
    throw new UnauthorizedError('Utilisateur non authentifié');
  }

  const users = await prisma.$queryRaw<UserMfaResult[]>`
    SELECT mfaEnabled FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  res.json({
    success: true,
    data: {
      mfaEnabled: users[0].mfaEnabled,
    },
  });
};

// Régénérer les codes de secours
export const regenerateBackupCodes = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.userId;
  const { code } = req.body;

  if (!userId) {
    throw new UnauthorizedError('Utilisateur non authentifié');
  }

  const users = await prisma.$queryRaw<UserMfaResult[]>`
    SELECT id, mfaSecret, mfaEnabled FROM users WHERE id = ${userId}
  `;

  if (!users || users.length === 0) {
    throw new UnauthorizedError('Utilisateur non trouvé');
  }

  const user = users[0];

  if (!user.mfaEnabled || !user.mfaSecret) {
    throw new AppError('Le MFA n\'est pas activé', 400);
  }

  // Vérifier le code OTP
  const isValid = verifyTotpCode(user.mfaSecret, code);

  if (!isValid) {
    throw new AppError('Code OTP invalide', 400);
  }

  // Générer de nouveaux codes de secours
  const backupCodes = Array.from({ length: 8 }, () => 
    crypto.randomBytes(3).toString('hex').toUpperCase()
  );

  const backupCodesJson = JSON.stringify(backupCodes);

  await prisma.$executeRaw`
    UPDATE users SET mfaBackupCodes = ${backupCodesJson} WHERE id = ${userId}
  `;

  res.json({
    success: true,
    data: {
      backupCodes,
    },
  });
};
