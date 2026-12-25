import { findPlace, isStayTaken, type Place, type PlaceId, places, sayStay, type TakenPeriod, today } from "@shared/booking";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useTakenPeriods } from "@/pages/Booking/use-taken-periods";

/** The nights crossed out in the booking calendar, kept by the owners. */
export const AdminAvailability = () => {
  const { t } = useTranslation();
  const [periods, setPeriods] = useTakenPeriods("/admin/availability");
  const [saving, setSaving] = useState(false);

  if (periods === null) return <p role="alert">{t("admin.availability.loadFailed")}</p>;
  if (!periods) return null;

  const save = async (next: TakenPeriod[]) => {
    setSaving(true);
    try {
      setPeriods(await api<TakenPeriod[]>("/admin/availability", { method: "PUT", body: next }));
      toast.success(t("admin.availability.saved"));
      return true;
    } catch {
      toast.error(t("admin.availability.failed"));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { place, from, to } = Object.fromEntries(new FormData(form)) as { place: PlaceId; from: string; to: string };
    if (to <= from) toast.error(t("admin.availability.order"));
    else if (isStayTaken(periods, place, from, to)) toast.error(t("admin.availability.overlap"));
    else if (await save([...periods, { place, from, to }])) form.reset();
  };

  const upcoming = periods.filter(({ to }) => to >= today()).sort((a, b) => a.from.localeCompare(b.from));

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{t("admin.availability.title")}</h1>
        <p className="text-muted-foreground">{t("admin.availability.description")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("admin.availability.addTitle")}</h2>
          </CardTitle>
          <CardDescription>{t("admin.availability.addDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid items-end gap-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
            <div className="flex flex-col gap-2">
              <Label htmlFor="taken-place">{t("admin.availability.place")}</Label>
              <select id="taken-place" name="place" className="h-9 rounded-md border border-input bg-white px-3 text-sm">
                {places.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="taken-from">{t("admin.availability.from")}</Label>
              <Input id="taken-from" name="from" type="date" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="taken-to">{t("admin.availability.to")}</Label>
              <Input id="taken-to" name="to" type="date" required />
            </div>
            <Button type="submit" disabled={saving}>
              {t("admin.availability.add")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t("admin.availability.listTitle")}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {upcoming.length === 0 && <p className="text-muted-foreground">{t("admin.availability.empty")}</p>}
          <ul className="flex flex-col divide-y">
            {upcoming.map((period) => {
              const { name } = findPlace(period.place) as Place;
              const dates = sayStay(period.from, period.to);
              return (
                <li key={`${period.place}-${period.from}`} className="flex items-center justify-between gap-4 py-3">
                  <span>
                    <strong>{name}</strong> · {dates}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    aria-label={t("admin.availability.removeLabel", { name, dates })}
                    onClick={() => save(periods.filter((other) => other !== period))}
                  >
                    {t("admin.availability.remove")}
                  </Button>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </>
  );
};
