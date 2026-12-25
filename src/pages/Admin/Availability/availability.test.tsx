import type { TakenPeriod } from "@shared/booking";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { json, mockApi } from "@/test/api";
import { renderPage } from "@/test/render";
import { toast } from "@/test/sonner";
import { AdminAvailability } from ".";

vi.mock("sonner", () => import("@/test/sonner"));

const periods: TakenPeriod[] = [
  { place: "maison", from: "2099-08-01", to: "2099-08-08" },
  { place: "grand", from: "2099-07-01", to: "2099-07-08" },
  { place: "petit", from: "2020-07-01", to: "2020-07-08" },
];

const block = async (from: string, to: string) => {
  fireEvent.change(await screen.findByLabelText("Arrivée"), { target: { value: from } });
  fireEvent.change(screen.getByLabelText("Départ"), { target: { value: to } });
  await userEvent.setup().click(screen.getByRole("button", { name: "Bloquer ces dates" }));
};

describe("Availability page", () => {
  it("lists what is to come, soonest first, and frees dates", async () => {
    let saved: unknown;
    mockApi({
      "GET /api/admin/availability": json(200, periods),
      "PUT /api/admin/availability": (body) => {
        saved = body;
        return json(200, body);
      },
    });
    renderPage(<AdminAvailability />);
    const items = await screen.findAllByRole("listitem");
    expect(items.map((item) => item.querySelector("strong")?.textContent)).toEqual(["Grand chalet", "La maison"]);
    await userEvent.setup().click(screen.getByRole("button", { name: /Libérer Grand chalet/ }));
    expect(saved).toEqual([periods[0], periods[2]]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("blocks new dates", async () => {
    mockApi({ "GET /api/admin/availability": json(200, []), "PUT /api/admin/availability": (body) => json(200, body) });
    renderPage(<AdminAvailability />);
    expect(await screen.findByText(/Aucune date bloquée/)).toBeInTheDocument();
    await block("2099-07-01", "2099-07-08");
    expect(await screen.findByText(/du 1er juillet au 8 juillet 2099/)).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Calendrier mis à jour.");
    expect(screen.getByLabelText("Arrivée")).toHaveValue("");
  });

  it("refuses dates in the wrong order or already blocked", async () => {
    mockApi({ "GET /api/admin/availability": json(200, periods) });
    renderPage(<AdminAvailability />);
    await block("2099-07-08", "2099-07-01");
    expect(toast.error).toHaveBeenLastCalledWith("Le départ doit être après l’arrivée.");
    await block("2099-07-05", "2099-07-10");
    expect(toast.error).toHaveBeenLastCalledWith("Ces dates en recouvrent d’autres, déjà bloquées.");
  });

  it("says when saving failed, and keeps the form", async () => {
    mockApi({ "GET /api/admin/availability": json(200, []), "PUT /api/admin/availability": json(500) });
    renderPage(<AdminAvailability />);
    await block("2099-07-01", "2099-07-08");
    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("La mise à jour a échoué."));
    expect(screen.getByLabelText("Arrivée")).toHaveValue("2099-07-01");
  });

  it("says when the calendar cannot be loaded", async () => {
    mockApi({ "GET /api/admin/availability": json(500) });
    renderPage(<AdminAvailability />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Impossible de charger");
  });
});
