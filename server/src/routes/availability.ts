import { Router } from "express";
import { fullPeriods } from "../../../shared/booking.ts";
import type { AvailabilityStore } from "../availability/store.ts";
import type { RequestStore } from "../requests/store.ts";

/** The nights with nothing left, from the blocked dates and the confirmed stays. */
export const loadFullPeriods = async (availability: AvailabilityStore, requests: RequestStore) =>
  fullPeriods(...(await Promise.all([availability.get(), requests.confirmedStays()])));

/** GET /api/availability: the nights already taken, which the booking calendar crosses out. Dates only, no names. */
export const availabilityRouter = (availability: AvailabilityStore, requests: RequestStore) => {
  const router = Router();
  router.get("/", async (_req, res) => {
    res.json(await loadFullPeriods(availability, requests));
  });
  return router;
};
