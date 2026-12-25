import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { isDay, isNightTaken, sayDay, type TakenPeriod, today } from "../../shared/booking.ts";
import { emptyPricing } from "../../shared/pricing.ts";
import { createApp } from "../src/app.ts";
import { createAvailabilityStore } from "../src/availability/store.ts";
import { createRequestStore, type RequestStore } from "../src/requests/store.ts";
import { createSiteStore, type SiteStore } from "../src/site/store.ts";
import { useTestDatabase } from "./helpers/database.ts";
import { createFakeMailer } from "./helpers/fake-mailer.ts";

const booking = {
  place: "grand",
  from: "2099-07-15",
  to: "2099-07-18",
  guests: 4,
  name: "Jane <b>Doe</b>",
  phone: "06 00 00 00 00",
  email: "jane@example.com",
  message: "Un repas sur place ?",
};

const database = useTestDatabase();
let requests: RequestStore;
let site: SiteStore;
beforeEach(() => {
  requests = createRequestStore(database.db);
  site = createSiteStore(database.db);
});

const setup = ({ to = "owner@example.com" as string | undefined, taken = [] as TakenPeriod[], fails = false } = {}) => {
  const { mailer, sent: all } = createFakeMailer({ fails });
  const availability = { ...createAvailabilityStore(database.db), get: async () => taken };
  const app = createApp({ mailer, availability, requests, site, contact: { to, siteName: "Acme" } });
  return {
    /** The emails to the owners. */
    get sent() {
      return all.filter((email) => email.to === "owner@example.com");
    },
    receipts: () => all.filter((email) => email.to !== "owner@example.com"),
    send: (body: object) => request(app).post("/api/booking").send(body),
  };
};

describe("POST /api/booking", () => {
  it("emails the request to CONTACT_EMAIL, with replies going to the visitor", async () => {
    const app = setup();
    expect((await app.send(booking)).status).toBe(202);
    expect(app.sent).toHaveLength(1);
    expect(app.sent[0]).toMatchObject({
      to: "owner@example.com",
      replyTo: "jane@example.com",
      subject: "[Acme] Demande de réservation : Grand chalet, du 15 juillet au 18 juillet 2099",
    });
    expect(app.sent[0]?.text).toContain("3 nuits");
    expect(app.sent[0]?.text).toContain("Téléphone : 06 00 00 00 00");
    expect(app.sent[0]?.html).toContain("Jane &lt;b&gt;Doe&lt;/b&gt;");
  });

  it("does not need a message", async () => {
    const app = setup();
    expect((await app.send({ ...booking, message: undefined })).status).toBe(202);
    expect(app.sent[0]?.text).toContain("Message : (aucun)");
  });

  it("writes one night in the singular", async () => {
    const app = setup();
    await app.send({ ...booking, to: "2099-07-16" });
    expect(app.sent[0]?.text).toMatch(/, 1 nuit$/m);
  });

  it.each([
    ["place", { place: "yourte" }],
    ["from", { from: "2099-02-30" }],
    ["from", { from: "2020-07-15" }],
    ["to", { to: "2099-07-15" }],
    ["guests", { guests: 6 }],
    ["name", { name: " " }],
    ["phone", { phone: "06" }],
    ["email", { email: "jane" }],
  ])("refuses a wrong %s (%o)", async (field, change) => {
    const app = setup();
    const res = await app.send({ ...booking, ...change });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain(field);
    expect(app.sent).toHaveLength(0);
  });

  it("refuses dates that are taken, but not the nights around them", async () => {
    const app = setup({ taken: [{ place: "grand", from: "2099-07-17", to: "2099-07-20" }] });
    expect((await app.send(booking)).status).toBe(409);
    expect((await app.send({ ...booking, to: "2099-07-17" })).status).toBe(202);
    expect((await app.send({ ...booking, place: "maison" })).status).toBe(202);
    expect(app.sent).toHaveLength(2);
  });

  it("answers bots that fill the honeypot as if it worked, and sends nothing", async () => {
    const app = setup();
    expect((await app.send({ ...booking, website: "https://spam.example" })).status).toBe(202);
    expect(app.sent).toHaveLength(0);
  });

  it("limits each visitor to 5 requests an hour, mistakes not counted", async () => {
    const app = setup();
    expect((await app.send({})).status).toBe(400);
    for (let i = 0; i < 5; i++) expect((await app.send(booking)).status).toBe(202);
    expect((await app.send(booking)).status).toBe(429);
  });

  it("tells the visitor it arrived, without repeating what they typed", async () => {
    const app = setup();
    await app.send(booking);
    const [receipt] = app.receipts();
    expect(receipt).toMatchObject({ to: "jane@example.com", replyTo: "owner@example.com" });
    expect(receipt?.text).toContain("Grand chalet, du 15 juillet au 18 juillet 2099");
    expect(receipt?.text).toContain("06 69 72 72 21");
    expect(receipt?.text).not.toContain("Jane");
  });

  it("keeps the request with the price of the stay", async () => {
    await site.pricing.save({
      ...emptyPricing(),
      seasons: [{ id: "a", name: "Année", ranges: [{ from: "01-01", to: "12-31" }], note: "" }],
      prices: { ...emptyPricing().prices, grand: { a: { night: 100, weekend: null, week: null } } },
    });
    const app = setup();
    await app.send(booking);
    expect(await requests.list()).toMatchObject([{ name: "Jane <b>Doe</b>", status: "new", estimate: 300 }]);
    expect(app.sent[0]?.text).toContain("Prix estimé : 300 €");
  });

  it("answers 500 when the request could not be kept, so the visitor knows", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    requests.add = () => Promise.reject(new Error("MongoDB is down"));
    const app = setup();
    expect((await app.send(booking)).status).toBe(500);
    expect(app.receipts()).toHaveLength(0);
    expect(error).toHaveBeenCalled();
  });

  it("keeps the request without CONTACT_EMAIL, or when an email cannot be sent", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { mailer } = createFakeMailer();
    const app = createApp({ mailer, requests, site, availability: createAvailabilityStore(database.db) });
    expect((await request(app).post("/api/booking").send(booking)).status).toBe(202);
    expect((await setup({ fails: true }).send(booking)).status).toBe(202);
    expect(await requests.list()).toHaveLength(2);
    expect(await requests.list()).toMatchObject([{ estimate: null }, { estimate: null }]);
    expect(error).toHaveBeenCalledTimes(2);
  });
});

describe("days", () => {
  it("are real calendar days", () => {
    expect(isDay("2028-02-29")).toBe(true);
    expect(isDay("2027-02-29")).toBe(false);
    expect(isDay("tomorrow")).toBe(false);
  });

  it("are the gîte's, not the server's", () => {
    expect(today(new Date("2027-07-14T22:30:00Z"))).toBe("2027-07-15");
  });

  it("read as in French", () => {
    expect(sayDay("2027-08-01")).toBe("1er août");
    expect(sayDay("2027-08-11")).toBe("11 août");
  });

  it("are free again on the departure day", () => {
    const taken: TakenPeriod[] = [{ place: "grand", from: "2027-07-10", to: "2027-07-12" }];
    expect(isNightTaken(taken, "grand", "2027-07-11")).toBe(true);
    expect(isNightTaken(taken, "grand", "2027-07-12")).toBe(false);
  });
});
