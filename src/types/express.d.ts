import "express";

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
      };
      membership?: {
        id: string;
        organizationId: string;
        roleId: string;
        roleName: string;
        permissions: string[];
      };
    }
  }
}

export {};