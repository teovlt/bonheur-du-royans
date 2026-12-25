import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderPage } from "@/test/render";
import { LayoutWrapper } from "./layout-wrapper";

describe("Public pages' frame", () => {
  it("starts a page at its top and goes to the footer for Contact", async () => {
    renderPage(<LayoutWrapper />);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    await userEvent
      .setup()
      .click(within(screen.getByRole("navigation", { name: "Menu principal" })).getByRole("link", { name: "Contact" }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
