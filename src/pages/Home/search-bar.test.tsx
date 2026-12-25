import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderPage } from "@/test/render";
import { SearchBar } from "./search-bar";

describe("Search bar", () => {
  it("takes what was filled in to the booking page", async () => {
    const { router } = renderPage(<SearchBar />);
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Hébergement"), "La maison");
    fireEvent.change(screen.getByLabelText("Arrivée"), { target: { value: "2099-07-15" } });
    expect(screen.getByLabelText("Départ")).toHaveAttribute("min", "2099-07-15");
    await user.click(screen.getByRole("button", { name: "Voir les dates" }));
    expect(router.state.location.pathname).toBe("/reserver");
    expect(router.state.location.search).toBe("?hebergement=maison&arrivee=2099-07-15&voyageurs=2");
  });
});
