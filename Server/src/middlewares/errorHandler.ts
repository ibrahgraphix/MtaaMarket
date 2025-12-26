import { Request, Response, NextFunction } from "express";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error(err);

  const status = err.status || 500;
  const body: any = {
    message: err.message || "Internal Server Error",
  };

  if (err.errorCode) {
    body.errorCode = err.errorCode;
  }

  // include validation details if present
  if (err.details) body.details = err.details;

  res.status(status).json(body);
}
