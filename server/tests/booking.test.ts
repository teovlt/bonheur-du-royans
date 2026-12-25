import request from "supertest";
import { describe, expect, it } from "vitest";
import { isDay, isNightTaken, sayDay, type TakenPeriod, today } from "../../shared/booking.ts";
import { createApp } from "../src/app.ts";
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

const setup = ({ to = "owner@example.com" as string | undefined, taken = [] as TakenPeriod[], fails = false } = {}) => {
  const { mailer, sent } = createFakeMailer({ fails });
  const availability = { get: async () => taken, save: async () => taken };
  const app = createApp({ mailer, availability, contact: { to, siteName: "Acme" } });
  return { sent, send: (body: object) => request(app).post("/api/booking").send(body) };
};

describe("POST /api/booking", () => {
  it("emails the request to CONTACT_EMAIL, with replies going to the visitor", async () => {
    const { send, sent } = setup();
    expect((await send(booking)).status).toBe(202);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      to: "owner@example.com",
      replyTo: "jane@example.com",
      subject: "[Acme] Demande de réservation : Grand chalet, du 15 juillet au 18 juillet 2099",
    });
    expect(sent[0]?.text).toContain("3 nuits");
    expect(sent[0]?.text).toContain("Téléphone : 06 00 00 00 00");
    expect(sent[0]?.html).toContain("Jane &lt;b&gt;Doe&lt;/b&gt;");
  });

  it("does not need a message", async () => {
    const { send, sent } = setup();
    expect((await send({ ...booking, message: undefined })).status).toBe(202);
    expect(sent[0]?.text).toContain("Message : (aucun)");
  });

  it("writes one night in the singular", async () => {
    const { send, sent } = setup();
    await send({ ...booking, to: "2099-07-16" });
    expect(sent[0]?.text).toMatch(/, 1 nuit$/m);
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
    const { send, sent } = setup();
    const res = await send({ ...booking, ...change });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain(field);
    expect(sent).toHaveLength(0);
  });

  it("refuses dates that are taken, but not the nights around them", async () => {
    const { send, sent } = setup({ taken: [{ place: "grand", from: "2099-07-17", to: "2099-07-20" }] });
    expect((await send(booking)).status).toBe(409);
    expect((await send({ ...booking, to: "2099-07-17" })).status).toBe(202);
    expect((await send({ ...booking, place: "maison" })).status).toBe(202);
    expect(sent).toHaveLength(2);
  });

  it("answers bots that fill the honeypot as if it worked, and sends nothing", async () => {
    const { send, sent } = setup();
    expect((await send({ ...booking, website: "https://spam.example" })).status).toBe(202);
    expect(sent).toHaveLength(0);
  });

  it("limits each visitor to 5 requests an hour, mistakes not counted", async () => {
    const { send } = setup();
    expect((await send({})).status).toBe(400);
    for (let i = 0; i < 5; i++) expect((await send(booking)).status).toBe(202);
    expect((await send(booking)).status).toBe(429);
  });

  it("accepts the request without CONTACT_EMAIL, but sends nothing", async () => {
    const { mailer, sent } = createFakeMailer();
    const app = createApp({ mailer, availability: { get: async () => [], save: async () => [] } });
    expect((await request(app).post("/api/booking").send(booking)).status).toBe(202);
    expect(sent).toHaveLength(0);
  });

  it("answers 500 when the email cannot be sent, so the visitor knows", async () => {
    expect((await setup({ fails: true }).send(booking)).status).toBe(500);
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
