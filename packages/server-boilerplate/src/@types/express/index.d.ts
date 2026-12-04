declare global {
  namespace Express {
    export interface Request {
      ctx: Record<string, any>;
    }

    export interface Response {
      ctx: Record<string, any>;
    }
  }
}

export {};
