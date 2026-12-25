import { SITE_INFO_MAX, type SiteInfo, type SiteInfoField } from "@shared/site-info";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useSavedSite } from "../use-saved-site";

const fields: { name: SiteInfoField; label: string; placeholder?: string; type?: string; required?: boolean }[] = [
  { name: "phone", label: "Téléphone", type: "tel", required: true },
  { name: "email", label: "E-mail", type: "email", required: true },
  { name: "arrivalFrom", label: "Arrivée à partir de", placeholder: "16 h" },
  { name: "departureBefore", label: "Départ avant", placeholder: "11 h" },
  { name: "pets", label: "Les animaux sont-ils acceptés ?", placeholder: "Oui, sur demande, tenus en laisse." },
];

/** The phone, the email and the answers the owners keep up to date. */
export const AdminInfo = () => {
  const site = useSavedSite();
  const [saving, setSaving] = useState(false);

  if (site === null) return <p role="alert">Impossible de charger les infos pratiques. Rechargez la page.</p>;
  if (!site) return null;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      await api<SiteInfo>("/admin/info", { method: "PUT", body });
      toast.success("Infos enregistrées : le site est à jour.");
    } catch {
      toast.error("L’enregistrement a échoué. Vérifiez le téléphone et l’e-mail.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold">Infos pratiques</h1>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Affichées sur le site</h2>
          </CardTitle>
          <CardDescription>Une case laissée vide n’apparaît pas : la question correspondante est retirée du site.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            {fields.map(({ name, label, ...input }) => (
              <div key={name} className="flex flex-col gap-2 last-of-type:sm:col-span-2">
                <Label htmlFor={`info-${name}`}>{label}</Label>
                <Input id={`info-${name}`} name={name} defaultValue={site.info[name]} maxLength={SITE_INFO_MAX} {...input} />
              </div>
            ))}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving}>
                Enregistrer
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
};
