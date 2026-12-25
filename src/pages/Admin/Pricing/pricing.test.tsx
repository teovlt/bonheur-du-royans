import type { Pricing } from "@shared/pricing";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { json, mockApi } from "@/test/api";
import { renderPage } from "@/test/render";
import { filledSite } from "@/test/site";
import { toast } from "@/test/sonner";
import { AdminPricing } from ".";

vi.mock("sonner", () => import("@/test/sonner"));

const open = async (put: (body: unknown) => Response = (body) => json(200, body)) => {
  const saved: Pricing[] = [];
  mockApi({
    "GET /api/site": json(200, filledSite()),
    "PUT /api/admin/pricing": (body) => {
      saved.push(body as Pricing);
      return put(body);
    },
  });
  renderPage(<AdminPricing />);
  await screen.findByRole("heading", { level: 1, name: "Tarifs" });
  return { user: userEvent.setup(), saved };
};
const save = () => screen.getByRole("button", { name: "Enregistrer les tarifs" });
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("Prices page of the back office", () => {
  it("saves prices, an empty one meaning not offered", async () => {
    const { user, saved } = await open();
    expect(save()).toBeDisabled();
    type("Grand chalet, La nuit, Haute saison", "130");
    type("Grand chalet, La semaine, Haute saison", "");
    type("Petit chalet, La nuit, Basse saison", "-5");
    await user.click(save());
    expect(saved[0].prices.grand.haute).toEqual({ night: 130, weekend: null, week: null });
    expect(saved[0].prices.petit.basse).toEqual({ night: 0, weekend: null, week: null });
    expect(toast.success).toHaveBeenCalled();
    expect(save()).toBeDisabled();
  });

  it("adds a season, once it has a name and real dates of its own", async () => {
    const { user, saved } = await open();
    await user.click(screen.getByRole("button", { name: "Ajouter une saison" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Donnez un nom à chaque saison.");
    fireEvent.change(screen.getAllByLabelText("Nom de la saison")[2], { target: { value: "Noël" } });
    type("Précision pour Noël", "3 nuits minimum");
    await user.click(screen.getAllByRole("button", { name: "Ajouter une période" })[2]);
    await user.type(screen.getByLabelText("Noël, période 1, début"), "18/12");
    await user.type(screen.getByLabelText("Noël, période 1, fin"), "31/02");
    expect(screen.getByRole("alert")).toHaveTextContent("n’est pas valable");
    type("Noël, période 1, fin", "31/12");
    expect(screen.getByRole("alert")).toHaveTextContent("Le 18/12 est dans deux périodes");
    expect(save()).toBeDisabled();
    type("Basse saison, période 1, fin", "17/12");
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("du 01/01 au 30/06");
    await user.click(save());
    expect(saved[0].seasons[2]).toMatchObject({ name: "Noël", ranges: [{ from: "12-18", to: "12-31" }], note: "3 nuits minimum" });
  });

  it("removes a period, then a season with its prices, but never the last season", async () => {
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { user, saved } = await open();
    await user.click(screen.getAllByRole("button", { name: "Ajouter une période" })[0]);
    type("Basse saison, période 2, début", "01/07");
    expect(screen.getByLabelText("Basse saison, période 1, début")).toHaveValue("01/09");
    await user.click(screen.getByRole("button", { name: "Retirer la période 2 de Basse saison" }));
    await user.click(screen.getByRole("button", { name: "Retirer la période 1 de Basse saison" }));
    const remove = screen.getByRole("button", { name: "Supprimer la saison Haute saison" });
    await user.click(remove);
    await user.click(remove);
    expect(screen.queryByRole("button", { name: /Supprimer la saison/ })).toBeNull();
    await user.click(save());
    expect(saved[0].seasons.map(({ id, ranges }) => [id, ranges])).toEqual([["basse", []]]);
    expect(saved[0].prices.grand).toEqual({ basse: { night: 80, weekend: null, week: 500 } });
  });

  it("edits the extras", async () => {
    const { user, saved } = await open();
    await user.click(screen.getByRole("button", { name: "Ajouter un supplément" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Donnez un nom à chaque supplément.");
    fireEvent.change(screen.getAllByLabelText("Nom du supplément")[1], { target: { value: "Draps" } });
    type("Unité de Draps", "par personne");
    type("Prix de Draps", "10");
    type("Prix de Ménage", "");
    await user.click(screen.getByRole("button", { name: "Supprimer Ménage" }));
    await user.click(save());
    expect(saved[0].extras).toMatchObject([{ name: "Draps", unit: "par personne", price: 10 }]);
  });

  it("simulates a stay with the prices on screen", async () => {
    await open();
    expect(screen.getByText("Choisissez une arrivée et un départ.")).toBeInTheDocument();
    type("Arrivée", "2027-07-05");
    type("Départ", "2027-07-04");
    expect(screen.getByText("Le départ doit être après l’arrivée.")).toBeInTheDocument();
    type("Départ", "2027-07-13");
    expect(screen.getByText("8 nuits : 820 € (1 semaine : 700 € + 1 nuit : 120 €)")).toBeInTheDocument();
    type("Hébergement", "entiere");
    expect(screen.getByText(/Pas de prix pour ces dates/)).toBeInTheDocument();
  });

  it("keeps the changes on screen when saving failed", async () => {
    const { user } = await open(() => json(500));
    type("Grand chalet, La nuit, Haute saison", "130");
    await user.click(save());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByLabelText("Grand chalet, La nuit, Haute saison")).toHaveValue(130);
    expect(save()).toBeEnabled();
  });

  it("says when the prices cannot be loaded", async () => {
    mockApi({ "GET /api/site": json(500) });
    renderPage(<AdminPricing />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Impossible de charger");
  });
});
