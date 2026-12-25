import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.ts";
import { type Auth, createAuth } from "../src/auth/auth.ts";
import { type AvailabilityStore, createAvailabilityStore } from "../src/availability/store.ts";
import { createRequestStore } from "../src/requests/store.ts";
import { SITE_URL, signedInCookie } from "./helpers/admin-session.ts";
import { useTestDatabase } from "./helpers/database.ts";

const database = useTestDatabase();
let auth: Auth;
let availability: AvailabilityStore;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  auth = createAuth(database.db, { secret: "x".repeat(32), baseURL: SITE_URL });
  availability = createAvailabilityStore(database.db);
  app = createApp({ auth, availability, requests: createRequestStore(database.db) });
});

const periods = [{ place: "grand" as const, from: "2027-07-10", to: "2027-07-13" }];
const put = (body: object, cookie = "") => request(app).put("/api/admin/availability").set("Cookie", cookie).send(body);

describe("GET /api/availability", () => {
  it("is public, and empty until dates are blocked", async () => {
    expect((await request(app).get("/api/availability")).body).toEqual([]);
    await availability.save(periods);
    expect((await request(app).get("/api/availability")).body).toEqual(periods);
  });
});

describe("PUT /api/admin/availability", () => {
  it.each(["admin", "dev"] as const)("lets a %s save the calendar", async (role) => {
    const res = await put(periods, await signedInCookie(auth, app, { role }));
    expect(res.status).toBe(200);
    expect(await availability.get()).toEqual(periods);
  });

  it("refuses unknown places and impossible periods", async () => {
    const cookie = await signedInCookie(auth, app);
    expect((await put([{ ...periods[0], place: "yourte" }], cookie)).status).toBe(400);
    expect((await put([{ ...periods[0], to: "2027-07-10" }], cookie)).status).toBe(400);
  });

  it("refuses visitors without a session", async () => {
    expect((await put(periods)).status).toBe(401);
  });
});
