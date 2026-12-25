import { Router } from "express";
import type { SiteStore } from "../site/store.ts";

/** GET /api/site: the price list and the practical details every public page reads. */
export const siteRouter = (store: SiteStore) => {
  const router = Router();
  router.get("/", async (_req, res) => {
    const [pricing, info] = await Promise.all([store.pricing.get(), store.info.get()]);
    res.json({ pricing, info });
  });
  return router;
};
