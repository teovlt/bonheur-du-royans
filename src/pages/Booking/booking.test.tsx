import type { TakenPeriod } from "@shared/booking";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/lib/site";
import { json, mockApi } from "@/test/api";
import { renderPage } from "@/test/render";
import { filledSite } from "@/test/site";
import { Booking } from ".";
import { initialStay } from "./initial-stay";

const taken: TakenPeriod[] = [{ place: "grand", from: "2027-07-10", to: "2027-07-13" }];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2027-07-05T10:00:00Z"), toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

const open = (search = "", routes: Parameters<typeof mockApi>[0] = {}) => {
  mockApi({ "GET /api/availability": json(200, taken), ...routes });
  renderPage(<Booking />, { path: "/reserver", url: `/reserver${search}` });
  return userEvent.setup();
};
const day = (name: string) => screen.getByRole("button", { name });
const stay = "?hebergement=grand&arrivee=2027-07-15&depart=2027-07-18&voyageurs=4";

const fillAndSend = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText("Votre nom"), "Jane");
  await user.type(screen.getByLabelText("Votre téléphone"), "0600000000");
  await user.type(screen.getByLabelText("Votre e-mail"), "jane@example.com");
  await user.type(screen.getByLabelText("Un mot pour nous ?"), "Bonjour");
  await user.click(screen.getByRole("button", { name: "Envoyer ma demande" }));
};

describe("Calendar", () => {
  it("crosses out taken nights and past days", async () => {
    open();
    await waitFor(() => expect(day("10 juillet, complet")).toBeDisabled());
    expect(day("12 juillet, complet")).toBeDisabled();
    expect(day("13 juillet")).toBeEnabled();
    expect(day("4 juillet")).toBeDisabled();
    expect(day("5 juillet")).toBeEnabled();
  });

  it("takes an arrival then a departure, which may be the next guests' arrival day", async () => {
    const user = open();
    await waitFor(() => expect(day("10 juillet, complet")).toBeDisabled());
    await user.click(day("8 juillet"));
    expect(screen.getByText("Arrivée le 8 juillet, choisissez le départ")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choisissez vos dates" })).toBeDisabled();
    await user.click(day("10 juillet"));
    expect(screen.getByText("du 8 juillet au 10 juillet 2027")).toBeInTheDocument();
    expect(screen.getByText("2 nuits")).toBeInTheDocument();
    expect(day("9 juillet")).toHaveAttribute("aria-pressed", "true");
  });

  it("starts again when the stay would run over taken nights, or once it is complete", async () => {
    const user = open();
    await waitFor(() => expect(day("10 juillet, complet")).toBeDisabled());
    await user.click(day("8 juillet"));
    await user.click(day("20 juillet"));
    expect(screen.getByText("Arrivée le 20 juillet, choisissez le départ")).toBeInTheDocument();
    await user.click(day("22 juillet"));
    await user.click(day("1er août"));
    expect(screen.getByText("Arrivée le 1er août, choisissez le départ")).toBeInTheDocument();
  });

  it("draws the stay up to the day under the pointer, as far as it can go", async () => {
    const user = open();
    await waitFor(() => expect(day("10 juillet, complet")).toBeDisabled());
    await user.click(day("6 juillet"));
    await user.hover(day("9 juillet"));
    expect(day("8 juillet")).toHaveClass("bg-sky");
    await user.hover(day("20 juillet"));
    expect(day("8 juillet")).not.toHaveClass("bg-sky");
  });

  it("goes from month to month, never into the past", async () => {
    const user = open();
    expect(day("Mois d’avant")).toBeDisabled();
    await user.click(day("Mois d’après"));
    expect(screen.getByRole("heading", { name: "septembre 2027" })).toBeInTheDocument();
    await user.click(day("Mois d’avant"));
    expect(screen.getByRole("heading", { name: "juillet 2027" })).toBeInTheDocument();
  });

  it("says when it could not be loaded", async () => {
    open("", { "GET /api/availability": json(500) });
    expect(await screen.findByRole("alert")).toHaveTextContent("n’a pas pu se charger");
  });
});

describe("Booking page", () => {
  it("changes the accommodation, and keeps the guests within its limit", async () => {
    const user = open("?voyageurs=5");
    await user.click(screen.getByRole("button", { name: /Petit chalet/ }));
    expect(screen.getByText("2 voyageurs")).toBeInTheDocument();
    expect(day("Un voyageur de plus")).toBeDisabled();
    await user.click(day("Un voyageur de moins"));
    expect(screen.getByText("1 voyageur")).toBeInTheDocument();
    expect(day("Un voyageur de moins")).toBeDisabled();
    await user.click(day("Un voyageur de plus"));
    expect(screen.getByText("2 voyageurs")).toBeInTheDocument();
  });

  it("refuses dates from the URL that are taken", async () => {
    open("?hebergement=grand&arrivee=2027-07-09&depart=2027-07-12");
    expect(await screen.findByRole("alert")).toHaveTextContent("Ces dates sont déjà prises");
    expect(screen.getByRole("button", { name: "Choisissez vos dates" })).toBeDisabled();
  });

  it("sends the request, thanks the visitor and lets them change it", async () => {
    let sent: unknown;
    const user = open(stay, {
      "POST /api/booking": (body) => {
        sent = body;
        return json(202, { sent: true });
      },
    });
    await fillAndSend(user);
    expect(await screen.findByRole("status")).toHaveTextContent("Grand chalet, du 15 juillet au 18 juillet 2027, 4 voyageurs");
    expect(sent).toEqual({
      place: "grand",
      from: "2027-07-15",
      to: "2027-07-18",
      guests: 4,
      name: "Jane",
      phone: "0600000000",
      email: "jane@example.com",
      message: "Bonjour",
      website: "",
    });
    await user.click(screen.getByRole("button", { name: "Modifier ma demande" }));
    expect(screen.getByLabelText("Votre nom")).toHaveValue("Jane");
  });

  it("marks the fields the server refused", async () => {
    const user = open(stay, { "POST /api/booking": json(400, { fields: ["phone"] }) });
    await fillAndSend(user);
    expect(await screen.findByRole("alert")).toHaveTextContent("Vérifiez");
    expect(screen.getByLabelText("Votre téléphone")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Votre nom")).toHaveAttribute("aria-invalid", "false");
  });

  it("loads the calendar again when someone was faster", async () => {
    let calls = 0;
    const user = open(stay, {
      "GET /api/availability": () => json(200, calls++ ? [{ place: "grand", from: "2027-07-15", to: "2027-07-18" }] : []),
      "POST /api/booking": json(409),
    });
    await fillAndSend(user);
    expect(await screen.findByText("Ces dates viennent d’être prises. Choisissez-en d’autres.")).toBeInTheDocument();
    expect(await screen.findByText("Ces dates sont déjà prises. Choisissez-en d’autres.")).toBeInTheDocument();
  });

  it("keeps the message when the calendar cannot be loaded again", async () => {
    let calls = 0;
    const user = open(stay, { "GET /api/availability": () => json(calls++ ? 500 : 200, []), "POST /api/booking": json(409) });
    await fillAndSend(user);
    expect(await screen.findByRole("alert")).toHaveTextContent("viennent d’être prises");
  });

  it.each([
    [429, "dans une heure"],
    [500, "n’a pas pu partir"],
  ])("explains a %i answer", async (status, text) => {
    const user = open(stay, { "POST /api/booking": json(status) });
    await fillAndSend(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });

  it("explains an unreadable answer", async () => {
    const user = open(stay, { "POST /api/booking": new Response("<html>", { headers: { "Content-Type": "application/json" } }) });
    await fillAndSend(user);
    expect(await screen.findByRole("alert")).toHaveTextContent("n’a pas pu partir");
  });
});

describe("Price of the stay", () => {
  it("is worked out from the back office's prices", async () => {
    mockApi({ "GET /api/availability": json(200, []), "GET /api/site": json(200, filledSite()) });
    renderPage(
      <SiteProvider>
        <Booking />
      </SiteProvider>,
      { path: "/reserver", url: `/reserver${stay}` },
    );
    expect(await screen.findByText("Total estimé")).toBeInTheDocument();
    expect(screen.getAllByText("360 €")).toHaveLength(2);
    expect(screen.queryByText("Tarif à confirmer ensemble")).toBeNull();
  });
});

describe("initialStay", () => {
  const from = (query: string) => {
    const { place, ...rest } = initialStay(new URLSearchParams(query));
    return { place: place.id, ...rest };
  };

  it("picks an accommodation large enough when none is asked for", () => {
    expect(from("")).toEqual({ place: "grand", guests: 2, from: null, to: null });
    expect(from("voyageurs=8").place).toBe("maison");
    expect(from("voyageurs=40")).toMatchObject({ place: "entiere", guests: 15 });
  });

  it("ignores impossible values", () => {
    expect(from("hebergement=yourte&voyageurs=-3&arrivee=hier&depart=2027-07-09")).toEqual({
      place: "grand",
      guests: 2,
      from: null,
      to: null,
    });
    expect(from("arrivee=2027-07-20&depart=2027-07-19")).toMatchObject({ from: "2027-07-20", to: null });
    expect(from("arrivee=2020-01-01")).toMatchObject({ from: null });
  });
});
