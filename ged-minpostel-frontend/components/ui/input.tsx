// ============================================================
// Composant : Input
// CHEMIN    : components/ui/input.tsx
// GED-MINPOSTEL — Champ de saisie avec label, erreur et icônes
// ============================================================

import * as React from "react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Label affiché au-dessus du champ */
  label?: string;
  /** Message d'erreur affiché sous le champ */
  erreur?: string;
  /** Message d'aide affiché sous le champ (masqué si erreur) */
  aide?: string;
  /** Icône affichée à gauche (intérieur du champ) */
  iconeGauche?: React.ReactNode;
  /** Icône ou bouton affiché à droite (ex : toggle mot de passe) */
  iconeDroite?: React.ReactNode;
  /** Si true, le champ est requis (ajoute * au label) */
  requis?: boolean;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      erreur,
      aide,
      iconeGauche,
      iconeDroite,
      requis,
      id,
      className,
      disabled,
      ...props
    },
    ref,
  ) => {
    // Génère un id stable si non fourni
    const inputId = id ?? React.useId();

    return (
      <div className="flex flex-col gap-1">
        {/* Label */}
        {label && (
          <label htmlFor={inputId} className="form-label">
            {label}
            {requis && (
              <span className="text-cm-rouge ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        {/* Wrapper champ + icônes */}
        <div className="relative">
          {/* Icône gauche */}
          {iconeGauche && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              {iconeGauche}
            </span>
          )}

          {/* Champ */}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={!!erreur}
            aria-describedby={
              erreur
                ? `${inputId}-erreur`
                : aide
                  ? `${inputId}-aide`
                  : undefined
            }
            className={cn(
              "input-field",
              iconeGauche && "pl-10",
              iconeDroite && "pr-10",
              erreur &&
                "border-cm-rouge focus:ring-cm-rouge/20 focus:border-cm-rouge",
              disabled && "opacity-60",
              className,
            )}
            {...props}
          />

          {/* Icône droite */}
          {iconeDroite && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              {iconeDroite}
            </span>
          )}
        </div>

        {/* Message d'erreur */}
        {erreur && (
          <p
            id={`${inputId}-erreur`}
            role="alert"
            className="form-error flex items-center gap-1"
          >
            {erreur}
          </p>
        )}

        {/* Message d'aide (masqué si erreur présente) */}
        {aide && !erreur && (
          <p id={`${inputId}-aide`} className="text-xs text-slate-400">
            {aide}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";

// ----------------------------------------------------------
// Composant Textarea (même logique)
// ----------------------------------------------------------

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  erreur?: string;
  aide?: string;
  requis?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, erreur, aide, requis, id, className, disabled, ...props }, ref) => {
    const textareaId = id ?? React.useId();

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={textareaId} className="form-label">
            {label}
            {requis && (
              <span className="text-cm-rouge ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          aria-invalid={!!erreur}
          aria-describedby={
            erreur
              ? `${textareaId}-erreur`
              : aide
                ? `${textareaId}-aide`
                : undefined
          }
          className={cn(
            "input-field resize-none min-h-[100px]",
            erreur &&
              "border-cm-rouge focus:ring-cm-rouge/20 focus:border-cm-rouge",
            disabled && "opacity-60",
            className,
          )}
          {...props}
        />

        {erreur && (
          <p id={`${textareaId}-erreur`} role="alert" className="form-error">
            {erreur}
          </p>
        )}

        {aide && !erreur && (
          <p id={`${textareaId}-aide`} className="text-xs text-slate-400">
            {aide}
          </p>
        )}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";
