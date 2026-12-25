import { fromNodeHeaders } from "better-auth/node";
import { type RequestHandler, Router } from "express";
import { z } from "zod";
import { isStayTaken, requestStatuses } from "../../../shared/booking.ts";
import { pricingLimits } from "../../../shared/pricing.ts";
import type { Role } from "../../../shared/roles.ts";
import type { Auth } from "../auth/auth.ts";
import { type AvailabilityStore, takenPeriodsSchema } from "../availability/store.ts";
import type { BackupService } from "../backups/service.ts";
import { type LegalStore, legalInfoSchema } from "../legal/store.ts";
import type { RequestStore } from "../requests/store.ts";
import { pricingSchema, type SiteStore, siteInfoSchema } from "../site/store.ts";
import { loadFullPeriods } from "./availability.ts";

/** Lets the request through only with a session whose role is one of `allowed`. */
export const requireRole =
  (auth: Auth, allowed: readonly Role[]): RequestHandler =>
  async (req, res, next) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) {
      res.status(401).json({ error: "Sign in first" });
      return;
    }
    if (!allowed.includes(session.user.role as Role)) {
      res.status(403).json({ error: `Only for: ${allowed.join(", ")}` });
      return;
    }
    res.locals.session = session;
    next();
  };

interface AdminRouterOptions {
  auth: Auth;
  /** Each feature is optional so tests can mount only what they exercise; index.ts passes all of them. */
  availability?: AvailabilityStore;
  requests?: RequestStore;
  site?: SiteStore;
  backups?: BackupService;
  backupSchedule?: string | null;
  legal?: LegalStore;
}

/**
 * /api/admin: the back office's own API (accounts go through Better Auth's /api/auth/admin). Backups and the legal
 * information are the developer's business: dev accounts only. The requests, the
 * calendar, the prices and the practical details are the client's: every account.
 */
export const adminRouter = ({ auth, availability, requests, site, backups, backupSchedule = null, legal }: AdminRouterOptions) => {
  const router = Router();
  router.use(requireRole(auth, ["admin", "dev"]));
  if (availability) mountAvailability(router, availability);
  if (availability && requests) mountRequests(router, availability, requests);
  if (site) mountSite(router, site);
  router.use(requireRole(auth, ["dev"]));
  if (backups) mountBackups(router, backups, backupSchedule);
  if (legal) mountLegal(router, legal);
  return router;
};

const mountAvailability = (router: Router, availability: AvailabilityStore) => {
  // The dates blocked by hand only; the public calendar adds the confirmed stays
  router.get("/availability", async (_req, res) => {
    res.json(await availability.get());
  });
  router.put("/availability", async (req, res) => {
    const parsed = takenPeriodsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid periods" });
      return;
    }
    res.json(await availability.save(parsed.data));
  });
};

const requestChangeSchema = z.strictObject({
  status: z.enum(requestStatuses).optional(),
  note: z.string().trim().max(2000).optional(),
  agreedPrice: z.number().min(0).max(pricingLimits.price).nullable().optional(),
});

const mountRequests = (router: Router, availability: AvailabilityStore, requests: RequestStore) => {
  router.get("/requests", async (_req, res) => {
    res.json(await requests.list());
  });

  router.patch("/requests/:id", async (req, res) => {
    const parsed = requestChangeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid change" });
      return;
    }
    const request = await requests.get(req.params.id);
    if (!request) {
      res.status(404).json({ error: "No such request" });
      return;
    }
    const isConfirming = parsed.data.status === "confirmed" && request.status !== "confirmed";
    if (isConfirming && isStayTaken(await loadFullPeriods(availability, requests), request.place, request.from, request.to)) {
      res.status(409).json({ error: "These dates are taken" });
      return;
    }
    res.json(await requests.update(request.id, parsed.data));
  });

  router.delete("/requests/:id", async (req, res) => {
    if (await requests.remove(req.params.id)) res.status(204).end();
    else res.status(404).json({ error: "No such request" });
  });
};

const mountSite = (router: Router, site: SiteStore) => {
  router.put("/pricing", async (req, res) => {
    const parsed = pricingSchema.safeParse(req.body);
    if (!parsed.success)
      res.status(400).json({ error: "Invalid prices", fields: parsed.error.issues.map((issue) => issue.path.join(".")) });
    else res.json(await site.pricing.save(parsed.data));
  });

  router.put("/info", async (req, res) => {
    const parsed = siteInfoSchema.safeParse(req.body);
    if (!parsed.success)
      res.status(400).json({ error: "Invalid details", fields: parsed.error.issues.map((issue) => issue.path.join(".")) });
    else res.json(await site.info.save(parsed.data));
  });
};

const mountLegal = (router: Router, legal: LegalStore) => {
  router.put("/legal", async (req, res) => {
    const parsed = legalInfoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid legal information", fields: parsed.error.issues.map((issue) => issue.path.join(".")) });
      return;
    }
    res.json(await legal.save(parsed.data));
  });
};

const mountBackups = (router: Router, backups: BackupService, backupSchedule: string | null) => {
  router.get("/backups", async (_req, res) => {
    res.json({
      enabled: backups.enabled,
      schedule: backupSchedule,
      emailsCopies: backups.emailsCopies,
      backups: await backups.list(),
    });
  });

  router.post("/backups", async (_req, res) => {
    if (!backups.enabled) {
      res.status(409).json({ error: "Backups are disabled: BACKUP_ENCRYPTION_KEY is unset" });
      return;
    }
    res.status(201).json(await backups.run("manual"));
  });

  router.get("/backups/:name", async (req, res) => {
    const content = await backups.read(req.params.name);
    if (!content) {
      res.status(404).json({ error: "No such backup" });
      return;
    }
    res.attachment(req.params.name).type("application/octet-stream").send(content);
  });
};
