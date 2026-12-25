import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderPage } from "@/test/render";
import { Navbar } from "./navbar";

describe("Navbar", () => {
  it("links to every page and marks the current one", () => {
    renderPage(<Navbar />, { path: "/maison" });
    const menu = within(screen.getByRole("navigation", { name: "Menu principal" }));
    expect(menu.getByRole("link", { name: "Les chalets" })).toHaveAttribute("href", "/chalets");
    expect(menu.getByRole("link", { name: "La maison" })).toHaveAttribute("aria-current", "page");
    expect(menu.getByRole("link", { name: "Le Royans" })).toHaveAttribute("href", "/#royans");
    expect(menu.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/maison#contact");
    expect(menu.getByRole("link", { name: "Réserver" })).toHaveAttribute("href", "/reserver");
  });

  it("opens the mobile menu and closes it when a page is chosen", async () => {
    const { router } = renderPage(<Navbar />, { path: "/*", url: "/" });
    const user = userEvent.setup();
    expect(screen.queryByRole("navigation", { name: "Menu mobile" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    await user.click(within(screen.getByRole("navigation", { name: "Menu mobile" })).getByRole("link", { name: "Les chambres" }));
    expect(router.state.location.pathname).toBe("/chambres");
    expect(screen.queryByRole("navigation", { name: "Menu mobile" })).toBeNull();
  });
});
