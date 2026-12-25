import { Router } from "express";
import type { AvailabilityStore } from "../availability/store.ts";

/** GET /api/availability: the nights already taken, which the booking calendar crosses out. Dates only, no names. */
export const availabilityRouter = (store: AvailabilityStore) => {
  const router = Router();
  router.get("/", async (_req, res) => {
    res.json(await store.get());
  });
  return router;
};
