import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env, prisma } from '../config/index.js';

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // En mode développement, permettre l'accès sans authentification
    if (env.NODE_ENV === 'development' && !req.headers.authorization) {
      req.user = {
        userId: 'dev-user',
        email: 'dev@heavenservices.com',
        role: 'admin'
      };
      next();
      return;
    }

    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ 
        success: false, 
        message: 'Token d\'authentification manquant' 
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      
      // Vérifier que l'utilisateur existe toujours et est actif
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, actif: true }
      });

      if (!user || !user.actif) {
        res.status(401).json({ 
          success: false, 
          message: 'Utilisateur non trouvé ou désactivé' 
        });
        return;
      }

      req.user = decoded;
      next();
    } catch (jwtError) {
      res.status(401).json({ 
        success: false, 
        message: 'Token invalide ou expiré' 
      });
      return;
    }
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ 
        success: false, 
        message: 'Non authentifié' 
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ 
        success: false, 
        message: 'Accès non autorisé pour ce rôle' 
      });
      return;
    }

    next();
  };
};

export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      
      try {
        const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
        req.user = decoded;
      } catch {
        // Token invalide, on continue sans utilisateur
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
};
