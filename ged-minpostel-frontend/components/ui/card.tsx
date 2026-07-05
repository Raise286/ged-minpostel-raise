// ============================================================
// Composant : Card
// CHEMIN    : components/ui/card.tsx
// GED-MINPOSTEL — Carte avec sous-composants Header / Body / Footer
// ============================================================

import * as React from "react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Card (conteneur principal)
// ----------------------------------------------------------

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Supprime le padding interne si true (pour tableaux pleine largeur) */
  sansPadding?: boolean;
}

export function Card({
  sansPadding,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div className={cn("card", !sansPadding && "p-5", className)} {...props}>
      {children}
    </div>
  );
}

// ----------------------------------------------------------
// CardHeader
// ----------------------------------------------------------

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Affiche une bordure en bas du header */
  bordure?: boolean;
}

export function CardHeader({
  bordure = true,
  className,
  children,
  ...props
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-5 py-4",
        bordure && "border-b border-slate-100",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ----------------------------------------------------------
// CardTitle
// ----------------------------------------------------------

export function CardTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn("text-base font-semibold text-slate-800", className)}
      {...props}
    >
      {children}
    </h2>
  );
}

// ----------------------------------------------------------
// CardBody
// ----------------------------------------------------------

export function CardBody({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("px-5 py-4", className)} {...props}>
      {children}
    </div>
  );
}

// ----------------------------------------------------------
// CardFooter
// ----------------------------------------------------------

export interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  bordure?: boolean;
}

export function CardFooter({
  bordure = true,
  className,
  children,
  ...props
}: CardFooterProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-5 py-4",
        bordure && "border-t border-slate-100",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
