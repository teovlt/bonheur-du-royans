import { findPlace, type Place, plural, type RequestStatus, type StoredRequest, sayStay } from "@shared/booking";
import { sayEuros } from "@shared/pricing";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, api } from "@/lib/api";
import { phoneHref } from "@/lib/site";
import { cn } from "@/lib/utils";
import { REQUESTS_CHANGED } from "../requests-changed";

const statusLabels: Record<RequestStatus, string> = {
  new: "Nouvelle",
  answered: "Répondue",
  confirmed: "Confirmée",
  refused: "Refusée",
};
const statusColors: Record<RequestStatus, string> = {
  new: "bg-raspberry text-white",
  answered: "bg-sky text-burgundy",
  confirmed: "bg-[#2f6b3f] text-white",
  refused: "bg-muted text-muted-foreground",
};
/** What the owners can do next, by status. */
const actions: { to: RequestStatus; label: string }[] = [
  { to: "confirmed", label: "Confirmer le séjour" },
  { to: "answered", label: "Marquer répondue" },
  { to: "refused", label: "Refuser" },
  { to: "new", label: "Rouvrir" },
];

const receivedFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });

type Change = Partial<Pick<StoredRequest, "status" | "note" | "agreedPrice">>;

interface RequestCardProps {
  request: StoredRequest;
  onChange: (change: Change) => Promise<void>;
  onRemove: () => Promise<void>;
}

const RequestCard = ({ request, onChange, onRemove }: RequestCardProps) => {
  const { id, name, place, from, to, guests, phone, email, message, status, note, estimate, agreedPrice } = request;
  const { name: placeName } = findPlace(place) as Place;
  const subject = encodeURIComponent(`Votre séjour au Bonheur du Royans, ${sayStay(from, to)}`);

  const saveDetails = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { price, note: newNote } = Object.fromEntries(new FormData(event.currentTarget)) as { price: string; note: string };
    onChange({ agreedPrice: price === "" ? null : Number(price), note: newNote });
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-lg">{name}</h2>
            <p>
              <strong>{placeName}</strong>, {sayStay(from, to)}, {plural(guests, "voyageur")}
            </p>
            <p className="text-muted-foreground text-sm">Reçue le {receivedFormat.format(new Date(request.createdAt))}</p>
          </div>
          <span className={cn("rounded-full px-3 py-1 font-semibold text-sm", statusColors[status])}>{statusLabels[status]}</span>
        </div>

        <p className="flex flex-wrap gap-x-6 gap-y-1">
          <a href={phoneHref(phone)} className="font-medium underline">
            {phone}
          </a>
          <a href={`mailto:${email}?subject=${subject}`} className="font-medium underline">
            {email}
          </a>
        </p>
        {message && <p className="whitespace-pre-line rounded-md bg-muted px-4 py-3">{message}</p>}

        <form onSubmit={saveDetails} className="grid items-end gap-4 sm:grid-cols-[1fr_2fr_auto]">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`price-${id}`}>Prix convenu (€)</Label>
            <Input
              id={`price-${id}`}
              name="price"
              type="number"
              min={0}
              step="0.01"
              defaultValue={agreedPrice ?? ""}
              placeholder={estimate === null ? "pas de tarif" : `estimé ${sayEuros(estimate)}`}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`note-${id}`}>Note (pour vous seulement)</Label>
            <Input id={`note-${id}`} name="note" defaultValue={note} maxLength={2000} placeholder="Rappelé le 12, attend sa famille…" />
          </div>
          <Button type="submit" variant="outline">
            Enregistrer
          </Button>
        </form>

        <div className="flex flex-wrap gap-2 border-t pt-4">
          {actions
            .filter((action) => action.to !== status)
            .map((action) => (
              <Button
                key={action.to}
                size="sm"
                variant={action.to === "confirmed" ? "default" : "outline"}
                onClick={() => onChange({ status: action.to })}
              >
                {action.label}
              </Button>
            ))}
          <Button size="sm" variant="ghost" className="ml-auto" aria-label={`Supprimer la demande de ${name}`} onClick={onRemove}>
            Supprimer
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

/** The booking requests: the back office opens here. */
export const AdminRequests = () => {
  const [requests, setRequests] = useState<StoredRequest[] | null>();
  const [filter, setFilter] = useState<RequestStatus | null>(null);

  useEffect(() => {
    api<StoredRequest[]>("/admin/requests").then(setRequests, () => setRequests(null));
  }, []);

  if (requests === null) return <p role="alert">Impossible de charger les demandes. Rechargez la page.</p>;
  if (!requests) return null;

  const change = async (id: string, body: Change) => {
    try {
      const updated = await api<StoredRequest>(`/admin/requests/${id}`, { method: "PATCH", body });
      setRequests(requests.map((request) => (request.id === id ? updated : request)));
      window.dispatchEvent(new Event(REQUESTS_CHANGED));
      toast.success(body.status === "confirmed" ? "Séjour confirmé : ses dates sont prises dans le calendrier." : "Demande mise à jour.");
    } catch (error) {
      const isTaken = error instanceof ApiError && error.status === 409;
      toast.error(isTaken ? "Ces dates sont déjà prises : le séjour n’est pas confirmé." : "La mise à jour a échoué.");
    }
  };

  const remove = async ({ id, name }: StoredRequest) => {
    if (!window.confirm(`Supprimer définitivement la demande de ${name} ? Si le séjour est confirmé, ses dates redeviennent libres.`))
      return;
    try {
      await api(`/admin/requests/${id}`, { method: "DELETE" });
      setRequests(requests.filter((request) => request.id !== id));
      window.dispatchEvent(new Event(REQUESTS_CHANGED));
      toast.success("Demande supprimée.");
    } catch {
      toast.error("La suppression a échoué.");
    }
  };

  const shown = requests.filter(({ status }) => filter === null || status === filter);
  const filters = [null, "new", "answered", "confirmed", "refused"] as const;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Demandes</h1>
        <p className="text-muted-foreground">
          Répondez au voyageur par téléphone ou par e-mail, puis confirmez : les dates du séjour sont alors prises dans le calendrier du
          site. Le voyageur n’est pas prévenu automatiquement.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {filters.map((status) => (
          <Button
            key={status}
            size="sm"
            variant={status === filter ? "default" : "outline"}
            aria-pressed={status === filter}
            onClick={() => setFilter(status)}
          >
            {status ? `${statusLabels[status]}s` : "Toutes"} ({requests.filter((request) => !status || request.status === status).length})
          </Button>
        ))}
      </div>
      {shown.length === 0 && <p className="text-muted-foreground">Aucune demande ici pour l’instant.</p>}
      {shown.map((request) => (
        <RequestCard key={request.id} request={request} onChange={(body) => change(request.id, body)} onRemove={() => remove(request)} />
      ))}
    </>
  );
};
