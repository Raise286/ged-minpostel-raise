// ============================================================
// Composant : Select
// CHEMIN    : components/ui/select.tsx
// GED-MINPOSTEL — Menu déroulant stylisé
// ============================================================

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ----------------------------------------------------------
// Types
// ----------------------------------------------------------

export interface OptionSelect {
  valeur: string;
  libelle: string;
  desactive?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  erreur?: string;
  aide?: string;
  requis?: boolean;
  /** Options du select */
  options: OptionSelect[];
  /** Texte du placeholder (option vide) */
  placeholder?: string;
}

// ----------------------------------------------------------
// Composant
// ----------------------------------------------------------

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      erreur,
      aide,
      requis,
      options,
      placeholder,
      id,
      className,
      disabled,
      ...props
    },
    ref,
  ) => {
    const selectId = id ?? React.useId();

    return (
      <div className="flex flex-col gap-1">
        {/* Label */}
        {label && (
          <label htmlFor={selectId} className="form-label">
            {label}
            {requis && (
              <span className="text-cm-rouge ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        {/* Wrapper pour l'icône chevron */}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={!!erreur}
            aria-describedby={
              erreur
                ? `${selectId}-erreur`
                : aide
                  ? `${selectId}-aide`
                  : undefined
            }
            className={cn(
              "input-field appearance-none pr-9 cursor-pointer",
              erreur &&
                "border-cm-rouge focus:ring-cm-rouge/20 focus:border-cm-rouge",
              disabled && "opacity-60 cursor-not-allowed",
              className,
            )}
            {...props}
          >
            {/* Option placeholder */}
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}

            {/* Options */}
            {options.map((opt) => (
              <option
                key={opt.valeur}
                value={opt.valeur}
                disabled={opt.desactive}
              >
                {opt.libelle}
              </option>
            ))}
          </select>

          {/* Icône chevron */}
          <ChevronDown
            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        {/* Erreur */}
        {erreur && (
          <p id={`${selectId}-erreur`} role="alert" className="form-error">
            {erreur}
          </p>
        )}

        {/* Aide */}
        {aide && !erreur && (
          <p id={`${selectId}-aide`} className="text-xs text-slate-400">
            {aide}
          </p>
        )}
      </div>
    );
  },
);

Select.displayName = "Select";
