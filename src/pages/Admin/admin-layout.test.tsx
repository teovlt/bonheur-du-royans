import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { authClient } from "@/lib/auth-client";
import { json, mockApi } from "@/test/api";
import { setSession } from "@/test/auth-client";
import { DevOnly } from "./dev-only";
import { AdminLayout } from "./layout";
import { REQUESTS_CHANGED } from "./requests-changed";

vi.mock("@/lib/auth-client", () => import("@/test/auth-client"));

/** The back office with one page for everyone and one for devs, as src/router/routes.tsx sets it up. */
const renderAdmin = (url: string) => {
  const router = createMemoryRouter(
    [
      {
        path: "/admin",
        element: <AdminLayout />,
        children: [
          { index: true, element: <p>accounts page</p> },
          { element: <DevOnly />, children: [{ path: "/admin/backups", element: <p>backups page</p> }] },
        ],
      },
      { path: "/login", element: <p>login page</p> },
    ],
    { initialEntries: [url] },
  );
  render(<RouterProvider router={router} />);
  return router;
};

describe("Back office", () => {
  it("sends visitors without a session to the sign-in page", async () => {
    setSession(null);
    const router = renderAdmin("/admin/backups");
    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(router.state.location.state).toEqual({ from: "/admin/backups" });
  });

  it("shows nothing while the session loads", () => {
    setSession(undefined);
    renderAdmin("/admin");
    expect(screen.queryByText("accounts page")).toBeNull();
    expect(screen.queryByText("login page")).toBeNull();
  });

  it("shows a dev every section", () => {
    setSession("dev");
    renderAdmin("/admin/backups");
    expect(screen.getByText("backups page")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Infos légales" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sauvegardes" })).toBeInTheDocument();
    expect(document.title).toBe("Administration · Le Bonheur du Royans");
  });

  it("hides the technical sections from a client's admin, even by URL", () => {
    setSession("admin");
    renderAdmin("/admin/backups");
    expect(screen.queryByText("backups page")).toBeNull();
    expect(screen.getByText("Page introuvable")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Comptes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Disponibilités" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sauvegardes" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Infos légales" })).toBeNull();
  });

  it("counts the new requests, again when one changes", async () => {
    setSession("admin");
    let statuses = ["new", "new", "confirmed"];
    mockApi({
      "GET /api/admin/requests": () =>
        json(
          200,
          statuses.map((status) => ({ status })),
        ),
    });
    renderAdmin("/admin");
    expect(await screen.findByRole("link", { name: "Demandes 2 nouvelles" })).toBeInTheDocument();
    statuses = ["confirmed"];
    act(() => void window.dispatchEvent(new Event(REQUESTS_CHANGED)));
    expect(await screen.findByRole("link", { name: "Demandes" })).toBeInTheDocument();
  });

  it("opens the menu on a phone, and closes it on the page chosen", async () => {
    setSession("admin");
    renderAdmin("/admin");
    const user = userEvent.setup();
    const menu = screen.getByRole("button", { name: "Menu" });
    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("link", { name: "Demandes" }));
    expect(menu).toHaveAttribute("aria-expanded", "false");
    await user.click(menu);
    await user.click(screen.getByRole("link", { name: /Le Bonheur du Royans/ }));
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  it("signs out", async () => {
    setSession("dev");
    vi.mocked(authClient.signOut).mockResolvedValue({ data: {}, error: null } as never);
    renderAdmin("/admin");
    await userEvent.setup().click(screen.getByRole("button", { name: "Se déconnecter" }));
    expect(await screen.findByText("login page")).toBeInTheDocument();
  });
});
