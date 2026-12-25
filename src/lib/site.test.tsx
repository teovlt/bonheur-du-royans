import { emptyPricing } from "@shared/pricing";
import { defaultSiteInfo } from "@shared/site-info";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { questions } from "@/pages/Home/faq";
import { House } from "@/pages/House";
import { Prices } from "@/pages/Prices";
import { json, mockApi } from "@/test/api";
import { renderPage } from "@/test/render";
import { filledSite } from "@/test/site";
import { fromPrice, sayLowest } from "./prices";
import { phoneHref, SiteProvider } from "./site";

const { pricing, info } = filledSite();

describe("prices on the pages", () => {
  it("start from the lowest night, else the lowest week", () => {
    expect(fromPrice(pricing, "grand")).toBe("dès 80 € la nuit");
    expect(fromPrice(pricing, "maison")).toBe("300 € la nuit");
    expect(fromPrice(pricing, "petit")).toBe("400 € la semaine");
    expect(fromPrice(emptyPricing(), "grand")).toBe("Tarif sur demande");
    expect(sayLowest(pricing, ["entiere"], "week")).toBe("Sur demande");
  });

  it("come from the back office", async () => {
    mockApi({ "GET /api/site": json(200, filledSite()) });
    renderPage(
      <SiteProvider>
        <House />
      </SiteProvider>,
    );
    expect(await screen.findByText("300 € la nuit")).toBeInTheDocument();
    const row = within(screen.getByRole("row", { name: /La nuit/ }));
    expect(row.getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["Sur demande", "300 €"]);
  });
});

describe("Prices page", () => {
  it("shows the seasons, the prices, the extras and the practical details", async () => {
    mockApi({ "GET /api/site": json(200, filledSite()) });
    renderPage(
      <SiteProvider>
        <Prices />
      </SiteProvider>,
    );
    expect(await screen.findByRole("row", { name: "Grand chalet, la nuit 80 € 120 €" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: "Petit chalet, la semaine — 400 €" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: "La maison d’hôtes entière Sur demande Sur demande" })).toBeInTheDocument();
    expect(screen.getByText("du 1er juillet au 31 août")).toBeInTheDocument();
    expect(screen.getByText("7 nuits minimum")).toBeInTheDocument();
    expect(screen.getByText("40 € par séjour")).toBeInTheDocument();
    expect(screen.getByText("Arrivée à partir de 16 h")).toBeInTheDocument();
    expect(screen.getByText("Départ avant 11 h")).toBeInTheDocument();
  });
});

describe("practical details", () => {
  it("leave out the questions without an answer", () => {
    expect(questions(defaultSiteInfo())).toHaveLength(2);
    expect(questions(info).map(({ answer }) => answer)).toEqual(expect.arrayContaining(["À partir de 16 h, départ avant 11 h.", "Oui."]));
  });

  it("give a phone link that works from abroad", () => {
    expect(phoneHref("06 69 72 72 21")).toBe("tel:+33669727221");
    expect(phoneHref("+41 22 000 00 00")).toBe("tel:+41220000000");
  });
});
