import { Request, Response } from 'express';
import { prisma } from '../config/index.js';
import { NotFoundError } from '../middlewares/index.js';
import { generateArticleCode, PaginationQuery } from '../utils/index.js';

export const getArticles = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, sortBy, sortOrder } = req.query as unknown as PaginationQuery;
  const categorie = req.query.categorie as string | undefined;

  const skip = (page - 1) * limit;

  const where: any = {};

  if (search) {
    where.OR = [
      { designation: { contains: search } },
      { description: { contains: search } },
      { code: { contains: search } },
    ];
  }

  if (categorie) {
    where.categorie = categorie;
  }

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy || 'createdAt']: sortOrder || 'desc' },
    }),
    prisma.article.count({ where }),
  ]);

  res.json({
    success: true,
    data: articles,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getArticleById = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const article = await prisma.article.findUnique({
    where: { id },
  });

  if (!article) {
    throw new NotFoundError('Article');
  }

  res.json({
    success: true,
    data: article,
  });
};

export const createArticle = async (req: Request, res: Response): Promise<void> => {
  const data = req.body;

  const code = await generateArticleCode();

  const article = await prisma.article.create({
    data: {
      ...data,
      code,
    },
  });

  res.status(201).json({
    success: true,
    data: article,
    message: 'Article créé avec succès',
  });
};

export const updateArticle = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = req.body;

  const existing = await prisma.article.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Article');
  }

  const article = await prisma.article.update({
    where: { id },
    data,
  });

  res.json({
    success: true,
    data: article,
    message: 'Article mis à jour avec succès',
  });
};

export const deleteArticle = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  const existing = await prisma.article.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Article');
  }

  // Vérifier si l'article est utilisé
  const isUsed = await prisma.ligneFacture.findFirst({ where: { articleId: id } });
  if (isUsed) {
    await prisma.article.update({
      where: { id },
      data: { actif: false },
    });

    res.json({
      success: true,
      message: 'Article désactivé (utilisé dans des documents)',
    });
    return;
  }

  await prisma.article.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Article supprimé avec succès',
  });
};

export const getCategories = async (req: Request, res: Response): Promise<void> => {
  const categories = await prisma.article.findMany({
    where: { categorie: { not: null } },
    distinct: ['categorie'],
    select: { categorie: true },
  });

  res.json({
    success: true,
    data: categories.map((c: { categorie: string | null }) => c.categorie).filter(Boolean),
  });
};

export const getArticlesLowStock = async (req: Request, res: Response): Promise<void> => {
  const articles = await prisma.article.findMany({
    where: {
      stockActuel: { lte: prisma.article.fields.stockMinimum },
      actif: true,
    },
    orderBy: { stockActuel: 'asc' },
  });

  res.json({
    success: true,
    data: articles,
  });
};
