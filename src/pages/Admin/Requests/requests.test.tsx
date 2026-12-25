import type { StoredRequest } from "@shared/booking";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { json, mockApi } from "@/test/api";
import { renderPage } from "@/test/render";
import { toast } from "@/test/sonner";
import { AdminRequests } from ".";

vi.mock("sonner", () => import("@/test/sonner"));

const jane: StoredRequest = {
  id: "1",
  createdAt: "2027-01-05T10:00:00.000Z",
  place: "grand",
  from: "2027-07-15",
  to: "2027-07-18",
  guests: 4,
  name: "Jane",
  phone: "0600000000",
  email: "jane@example.com",
  message: "Un repas ?",
  status: "new",
  note: "",
  estimate: 360,
  agreedPrice: null,
};
const paul: StoredRequest = { ...jane, id: "2", name: "Paul", message: "", status: "confirmed", estimate: null, agreedPrice: 300 };

const open = async (routes: Parameters<typeof mockApi>[0] = {}) => {
  mockApi({ "GET /api/admin/requests": json(200, [jane, paul]), ...routes });
  renderPage(<AdminRequests />);
  await screen.findByRole("heading", { level: 1, name: "Demandes" });
  return userEvent.setup();
};

describe("Requests page", () => {
  it("shows the requests and filters them", async () => {
    const user = await open();
    expect(screen.getAllByRole("link", { name: "jane@example.com" })[0].getAttribute("href")).toMatch(
      /^mailto:jane@example\.com\?subject=/,
    );
    expect(screen.getAllByLabelText("Prix convenu (€)")[0]).toHaveAttribute("placeholder", "estimé 360 €");
    expect(screen.getAllByLabelText("Prix convenu (€)")[1]).toHaveValue(300);
    await user.click(screen.getByRole("button", { name: "Confirmées (1)" }));
    expect(screen.queryByRole("heading", { name: "Jane" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Refusées (0)" }));
    expect(screen.getByText(/Aucune demande ici/)).toBeInTheDocument();
  });

  it("confirms a stay", async () => {
    const user = await open({ "PATCH /api/admin/requests/1": (body) => json(200, { ...jane, ...(body as object) }) });
    await user.click(screen.getByRole("button", { name: "Confirmer le séjour" }));
    expect(toast.success).toHaveBeenCalledWith("Séjour confirmé : ses dates sont prises dans le calendrier.");
    expect(screen.getByRole("button", { name: "Confirmées (2)" })).toBeInTheDocument();
  });

  it("keeps the note and the price agreed, or takes the price away", async () => {
    const sent: unknown[] = [];
    const answer = (request: StoredRequest) => (body: unknown) => {
      sent.push(body);
      return json(200, { ...request, ...(body as object) });
    };
    const user = await open({ "PATCH /api/admin/requests/1": answer(jane), "PATCH /api/admin/requests/2": answer(paul) });
    const [prices, notes, buttons] = [
      screen.getAllByLabelText("Prix convenu (€)"),
      screen.getAllByLabelText(/^Note/),
      screen.getAllByRole("button", { name: "Enregistrer" }),
    ];
    await user.type(prices[0], "350");
    await user.type(notes[0], "Rappelée");
    await user.click(buttons[0]);
    await user.clear(prices[1]);
    await user.click(buttons[1]);
    expect(sent).toEqual([
      { agreedPrice: 350, note: "Rappelée" },
      { agreedPrice: null, note: "" },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Demande mise à jour.");
  });

  it.each([
    [409, "Ces dates sont déjà prises : le séjour n’est pas confirmé."],
    [500, "La mise à jour a échoué."],
  ])("explains a %i answer", async (status, text) => {
    const user = await open({ "PATCH /api/admin/requests/1": json(status) });
    await user.click(screen.getByRole("button", { name: "Confirmer le séjour" }));
    expect(toast.error).toHaveBeenCalledWith(text);
  });

  it("deletes a request, once confirmed", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const user = await open({
      "DELETE /api/admin/requests/1": new Response(null, { status: 204 }),
      "DELETE /api/admin/requests/2": json(500),
    });
    const remove = (name: string) => user.click(screen.getByRole("button", { name: `Supprimer la demande de ${name}` }));
    await remove("Jane");
    expect(screen.getByRole("heading", { name: "Jane" })).toBeInTheDocument();
    await remove("Jane");
    expect(screen.queryByRole("heading", { name: "Jane" })).toBeNull();
    await remove("Paul");
    expect(toast.error).toHaveBeenCalledWith("La suppression a échoué.");
    expect(confirm).toHaveBeenCalledTimes(3);
  });

  it("says when the requests cannot be loaded", async () => {
    mockApi({ "GET /api/admin/requests": json(500) });
    renderPage(<AdminRequests />);
    expect(within(await screen.findByRole("alert")).getByText(/Impossible de charger/)).toBeInTheDocument();
  });
});
