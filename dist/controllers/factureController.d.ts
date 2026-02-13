import { Request, Response } from 'express';
export declare const getFactures: (req: Request, res: Response) => Promise<void>;
export declare const getFactureById: (req: Request, res: Response) => Promise<void>;
export declare const createFacture: (req: Request, res: Response) => Promise<void>;
export declare const updateFacture: (req: Request, res: Response) => Promise<void>;
export declare const deleteFacture: (req: Request, res: Response) => Promise<void>;
export declare const getFacturePDF: (req: Request, res: Response) => Promise<void>;
export declare const envoyerFactureEmail: (req: Request, res: Response) => Promise<void>;
export declare const getFacturesImpayees: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=factureController.d.ts.map