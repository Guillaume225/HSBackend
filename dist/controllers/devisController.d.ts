import { Request, Response } from 'express';
export declare const getDevis: (req: Request, res: Response) => Promise<void>;
export declare const getDevisById: (req: Request, res: Response) => Promise<void>;
export declare const createDevis: (req: Request, res: Response) => Promise<void>;
export declare const updateDevis: (req: Request, res: Response) => Promise<void>;
export declare const updateStatutDevis: (req: Request, res: Response) => Promise<void>;
export declare const deleteDevis: (req: Request, res: Response) => Promise<void>;
export declare const envoyerDevisEmail: (req: Request, res: Response) => Promise<void>;
export declare const transformerDevis: (req: Request, res: Response) => Promise<void>;
export declare const getDevisPDF: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=devisController.d.ts.map