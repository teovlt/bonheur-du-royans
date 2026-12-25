import { emptyLegalInfo } from "@shared/legal";
import { emptyPricing } from "@shared/pricing";
import { defaultSiteInfo } from "@shared/site-info";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { authClient } from "@/lib/auth-client";
import { json, mockApi } from "@/test/api";
import { ok, setSession } from "@/test/auth-client";
import { routes } from "./routes";

vi.mock("@/lib/auth-client", () => import("@/test/auth-client"));

const open = (url: string) => {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [url] })} />);
};

describe("the app's pages", () => {
  it.each([
    ["/", "Dormez dans le A"],
    ["/chalets", "Les chalets en A"],
    ["/maison", "La maison"],
    ["/chambres", "Les chambres d’hôte"],
    ["/tarifs", "Tarifs"],
    ["/reserver", "Réserver"],
    ["/mentions-legales", "Mentions légales"],
    ["/confidentialite", "Politique de confidentialité"],
    ["/login", "Connexion"],
    ["/forgot-password", "Mot de passe oublié"],
    ["/reset-password", "Nouveau mot de passe"],
    ["/nothing-here", "Page introuvable"],
  ])("%s shows its page", async (url, heading) => {
    setSession(null);
    mockApi({ "GET /api/legal": json(200, emptyLegalInfo()), "GET /api/availability": json(200, []) });
    open(url);
    expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
  });

  it.each([
    ["/admin", "Demandes"],
    ["/admin/users", "Administrateurs"],
    ["/admin/tarifs", "Tarifs"],
    ["/admin/infos", "Infos pratiques"],
    ["/admin/availability", "Disponibilités"],
    ["/admin/backups", "Sauvegardes"],
    ["/admin/legal", "Informations légales"],
    ["/admin/nothing-here", "Page introuvable"],
  ])("%s shows its back-office page to a dev", async (url, heading) => {
    setSession("dev");
    vi.mocked(authClient.admin.listUsers).mockResolvedValue(ok({ users: [] }) as never);
    mockApi({
      "GET /api/legal": json(200, emptyLegalInfo()),
      "GET /api/admin/availability": json(200, []),
      "GET /api/admin/requests": json(200, []),
      "GET /api/site": json(200, { pricing: emptyPricing(), info: defaultSiteInfo() }),
      "GET /api/admin/backups": json(200, { enabled: true, schedule: null, emailsCopies: false, backups: [] }),
    });
    open(url);
    expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
  });
});
