// lib/mock/handlers/_helpers.ts
import { HttpResponse } from "msw";

export const LATENCE_MOCK = 400;

export const ok = <T>(data: T, message = "Opération réussie") =>
  HttpResponse.json({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  });

export const err = (
  message: string,
  code: number,
  erreurs?: Record<string, string>,
) =>
  HttpResponse.json(
    {
      success: false,
      message,
      erreurs: erreurs ?? null,
      code,
      timestamp: new Date().toISOString(),
    },
    { status: code },
  );
