"use client";

import * as React from "react";
import { Send, AlertCircle, ChevronDown } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/useAuth";
import { useUtilisateursListe } from "@/lib/hooks/useUtilisateurs";
import { Role } from "@/lib/types";

// L'ordre hiérarchique pour filtrer les supérieurs
const POIDS_ROLE: Partial<Record<Role, number>> = {
  [Role.CADRE_TRAITANT]: 1,
  [Role.CHEF_SERVICE]: 2,
  [Role.SOUS_DIRECTEUR]: 3,
  [Role.DIRECTEUR]: 4,
};

export function SoumissionCorrectionModal({
  ouverte,
  onFermer,
  onSoumettre,
  enCours,
}: {
  ouverte: boolean;
  onFermer: () => void;
  onSoumettre: (idSuperieur: string) => void;
  enCours: boolean;
}) {
  const { utilisateur } = useAuth();
  const [idSuperieur, setIdSuperieur] = React.useState("");

  // On récupère tous les utilisateurs pour filtrer côté client (en mode réel, on ferait un endpoint spécifique)
  const { data, isLoading } = useUtilisateursListe({ pageSize: 100 });

  // On filtre : même direction ET rôle supérieur au mien
  const superieurs = React.useMemo(() => {
    if (!data?.contenu || !utilisateur) return [];

    const monPoids = POIDS_ROLE[utilisateur.role] ?? 0;

    return data.contenu.filter(
      (u) =>
        u.idEntiteRattachement === utilisateur.idEntiteRattachement && // Même direction
        (POIDS_ROLE[u.role] ?? 0) > monPoids, // Est supérieur
    );
  }, [data, utilisateur]);

  return (
    <Dialog
      ouverte={ouverte}
      onFermer={onFermer}
      titre="Soumettre en correction"
      taille="md"
    >
      <div className="p-6">
        <p className="text-sm text-slate-600 mb-4">
          Veuillez sélectionner le supérieur hiérarchique à qui soumettre ces
          documents pour relecture et correction.
        </p>

        {isLoading ? (
          <p className="text-sm text-slate-500">Chargement des supérieurs...</p>
        ) : (
          <div className="relative mb-6">
            <label className="form-label">Sélectionner le supérieur *</label>
            <select
              value={idSuperieur}
              onChange={(e) => setIdSuperieur(e.target.value)}
              className="input-field appearance-none cursor-pointer w-full"
            >
              <option value="">— Choisir un supérieur —</option>
              {superieurs.map((sup) => (
                <option key={sup.id} value={sup.id}>
                  {sup.prenom} {sup.nom} — {sup.role.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-9 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button variante="ghost" onClick={onFermer} disabled={enCours}>
            Annuler
          </Button>
          <Button
            variante="primary"
            iconeGauche={<Send className="w-4 h-4" />}
            disabled={!idSuperieur || enCours}
            chargement={enCours}
            onClick={() => onSoumettre(idSuperieur)}
          >
            Envoyer le document
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
