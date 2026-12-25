import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import type { BookingRequest } from "../../shared/booking.ts";
import { emptyPricing } from "../../shared/pricing.ts";
import { defaultSiteInfo } from "../../shared/site-info.ts";
import { createApp } from "../src/app.ts";
import { type Auth, createAuth } from "../src/auth/auth.ts";
import { createAvailabilityStore } from "../src/availability/store.ts";
import { createRequestStore, type RequestStore } from "../src/requests/store.ts";
import { createSiteStore, type SiteStore } from "../src/site/store.ts";
import { SITE_URL, signedInCookie } from "./helpers/admin-session.ts";
import { useTestDatabase } from "./helpers/database.ts";
import { createFakeMailer } from "./helpers/fake-mailer.ts";

const database = useTestDatabase();
let auth: Auth;
let requests: RequestStore;
let site: SiteStore;
let app: ReturnType<typeof createApp>;
let cookie: string;

beforeEach(async () => {
  auth = createAuth(database.db, { secret: "x".repeat(32), baseURL: SITE_URL });
  requests = createRequestStore(database.db);
  site = createSiteStore(database.db);
  app = createApp({ auth, requests, site, availability: createAvailabilityStore(database.db) });
  cookie = await signedInCookie(auth, app, { role: "admin" });
});

const stay: BookingRequest = {
  place: "petit",
  from: "2099-07-15",
  to: "2099-07-18",
  guests: 2,
  name: "Jane",
  phone: "0600000000",
  email: "jane@example.com",
  message: "",
};
const call = (method: "get" | "put" | "patch" | "delete", path: string, body?: object) =>
  request(app)[method](`/api/admin${path}`).set("Cookie", cookie).send(body);

describe("/api/admin/requests", () => {
  it("lists the requests, the latest first", async () => {
    await requests.add(stay, 180);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await requests.add({ ...stay, name: "Paul" }, null);
    const { body } = await call("get", "/requests");
    expect(body.map(({ name }: BookingRequest) => name)).toEqual(["Paul", "Jane"]);
    expect(body[1]).toMatchObject({ ...stay, status: "new", note: "", estimate: 180, agreedPrice: null });
  });

  it("takes the dates in the public calendar when a stay is confirmed, and frees them when it is not anymore", async () => {
    const { id } = await requests.add(stay, null);
    expect((await call("patch", `/requests/${id}`, { status: "confirmed" })).body.status).toBe("confirmed");
    const taken = [{ place: "petit", from: stay.from, to: stay.to }];
    expect((await request(app).get("/api/availability")).body).toEqual(taken);
    expect((await call("get", "/availability")).body).toEqual([]);
    expect((await call("patch", `/requests/${id}`, { status: "confirmed" })).status).toBe(200);
    await call("patch", `/requests/${id}`, { status: "refused" });
    expect((await request(app).get("/api/availability")).body).toEqual([]);
  });

  it("refuses to confirm two stays on the same nights", async () => {
    const [first, second] = [await requests.add(stay, null), await requests.add(stay, null)];
    await call("patch", `/requests/${first.id}`, { status: "confirmed" });
    expect((await call("patch", `/requests/${second.id}`, { status: "confirmed" })).status).toBe(409);
    expect((await requests.get(second.id))?.status).toBe("new");
  });

  it("keeps a note and the price agreed", async () => {
    const { id } = await requests.add(stay, null);
    const res = await call("patch", `/requests/${id}`, { note: " Rappelée ", agreedPrice: 150 });
    expect(res.body).toMatchObject({ note: "Rappelée", agreedPrice: 150, status: "new" });
  });

  it("refuses unknown requests and changes", async () => {
    const { id } = await requests.add(stay, null);
    expect((await call("patch", `/requests/${id}`, { name: "Paul" })).status).toBe(400);
    expect((await call("patch", "/requests/nope", { note: "" })).status).toBe(404);
    expect((await call("delete", "/requests/nope")).status).toBe(404);
  });

  it("deletes a request", async () => {
    const { id } = await requests.add(stay, null);
    expect((await call("delete", `/requests/${id}`)).status).toBe(204);
    expect(await requests.list()).toEqual([]);
  });

  it("is closed to visitors", async () => {
    expect((await request(app).get("/api/admin/requests")).status).toBe(401);
  });

  it("lets MongoDB delete requests after 3 years, as the privacy policy says", async () => {
    await requests.prepare();
    const indexes = await database.db.collection("requests").indexes();
    expect(indexes).toContainEqual(expect.objectContaining({ key: { createdAt: 1 }, expireAfterSeconds: 94_608_000 }));
  });
});

describe("prices and practical details", () => {
  const pricing = {
    ...emptyPricing(),
    seasons: [{ id: "ete", name: "Été", ranges: [{ from: "07-01", to: "08-31" }], note: "" }],
    extras: [{ id: "menage", name: "Ménage", unit: "", price: 40 }],
  };

  it("start empty, but for the phone and the email", async () => {
    expect((await request(app).get("/api/site")).body).toEqual({ pricing: emptyPricing(), info: defaultSiteInfo() });
  });

  it("show what an admin saved", async () => {
    const info = { ...defaultSiteInfo(), arrivalFrom: "16 h" };
    expect((await call("put", "/pricing", pricing)).status).toBe(200);
    expect((await call("put", "/info", info)).status).toBe(200);
    expect((await request(app).get("/api/site")).body).toEqual({ pricing, info });
  });

  it("refuse what cannot be shown", async () => {
    const season = pricing.seasons[0];
    const overlap = { ...pricing, seasons: [season, { ...season, id: "autre" }] };
    expect((await call("put", "/pricing", overlap)).status).toBe(400);
    expect((await call("put", "/pricing", { ...pricing, seasons: [{ ...season, ranges: [{ from: "02-30", to: "03-01" }] }] })).status).toBe(
      400,
    );
    expect((await call("put", "/info", { ...defaultSiteInfo(), phone: "" })).body.fields).toEqual(["phone"]);
    expect((await request(app).put("/api/admin/pricing").send(pricing)).status).toBe(401);
  });

  it("are not reachable without their store", async () => {
    const availability = createAvailabilityStore(database.db);
    const { mailer } = createFakeMailer();
    for (const app of [createApp({ auth }), createApp({ mailer, availability }), createApp({ mailer, availability, requests })]) {
      expect((await request(app).get("/api/site")).status).toBe(404);
      expect((await request(app).post("/api/booking").send(stay)).status).toBe(404);
    }
  });
});
