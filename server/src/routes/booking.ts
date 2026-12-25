import { type RequestHandler, Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import {
  BOOKING_HONEYPOT,
  type BookingRequest,
  bookingLimits,
  findPlace,
  isDay,
  isStayTaken,
  nightsBetween,
  type Place,
  placeIds,
  plural,
  sayStay,
  today,
} from "../../../shared/booking.ts";
import { offerFor, quoteStay, sayEuros } from "../../../shared/pricing.ts";
import type { AvailabilityStore } from "../availability/store.ts";
import { escapeHtml, type Mailer } from "../email/mailer.ts";
import type { RequestStore } from "../requests/store.ts";
import type { SiteStore } from "../site/store.ts";
import { loadFullPeriods } from "./availability.ts";

const day = z.string().refine(isDay);

const bookingSchema = z
  .object({
    place: z.enum(placeIds),
    from: day,
    to: day,
    guests: z.number().int().min(1),
    name: z.string().trim().min(1).max(bookingLimits.name),
    phone: z.string().trim().min(bookingLimits.phoneMin).max(bookingLimits.phone),
    email: z.email().max(bookingLimits.email),
    message: z.string().trim().max(bookingLimits.message).default(""),
  })
  .refine(({ from }) => from >= today(), { path: ["from"] })
  .refine(({ from, to }) => from < to, { path: ["to"] })
  .refine(({ place, guests }) => guests <= (findPlace(place) as Place).max, { path: ["guests"] });

export const bookingEmail = (request: BookingRequest, estimate: number | null, siteName: string) => {
  const place = findPlace(request.place) as Place;
  const rows = [
    ["Hébergement", `${place.name} (${place.village})`],
    ["Dates", `${sayStay(request.from, request.to)}, ${plural(nightsBetween(request.from, request.to), "nuit")}`],
    ["Voyageurs", String(request.guests)],
    ["Prix estimé", estimate === null ? "à fixer ensemble" : sayEuros(estimate)],
    ["Nom", request.name],
    ["Téléphone", request.phone],
    ["E-mail", request.email],
    ["Message", request.message || "(aucun)"],
  ] as const;
  const footer =
    "Répondez à cet e-mail pour écrire au voyageur, puis confirmez le séjour dans l’administration du site : ses dates seront prises dans le calendrier.";
  return {
    subject: `[${siteName}] Demande de réservation : ${place.name}, ${sayStay(request.from, request.to)}`,
    text: `${rows.map(([label, value]) => `${label} : ${value}`).join("\n")}\n\n${footer}`,
    html: `<table cellpadding="6">${rows
      .map(
        ([label, value]) =>
          `<tr><th align="left" valign="top">${label}</th><td style="white-space: pre-wrap">${escapeHtml(value)}</td></tr>`,
      )
      .join("")}</table>
<p style="color: #666">${footer}</p>`,
  };
};

/** Tells the visitor their request arrived. It repeats nothing they typed: the form cannot be used to write to others. */
export const receiptEmail = ({ place, from, to }: BookingRequest, phone: string, siteName: string) => {
  const lines = [
    "Bonjour,",
    `Nous avons bien reçu votre demande : ${(findPlace(place) as Place).name}, ${sayStay(from, to)}.`,
    `Le séjour n’est pas encore réservé : nous vous répondons vite, par téléphone ou par e-mail. Une question ? Appelez-nous au ${phone}.`,
    `À bientôt,\n${siteName}`,
  ];
  return {
    subject: `Votre demande de réservation · ${siteName}`,
    text: lines.join("\n\n"),
    html: lines.map((line) => `<p>${escapeHtml(line).replace("\n", "<br>")}</p>`).join("\n"),
  };
};

interface BookingRouterOptions {
  mailer: Mailer;
  availability: AvailabilityStore;
  requests: RequestStore;
  site: SiteStore;
  /** Who is told about a request. Unset: it is only in the back office. */
  to?: string;
  siteName: string;
  /** Requests per visitor IP per hour. */
  limit?: number;
}

/**
 * POST /api/booking: keeps the request for the back office, emails it to CONTACT_EMAIL (Reply-To: the visitor) and
 * tells the visitor it arrived. Nothing is booked by itself.
 */
export const bookingRouter = ({ mailer, availability, requests, site, to, siteName, limit = 5 }: BookingRouterOptions) => {
  const router = Router();

  const send: RequestHandler = async (req, res) => {
    // Bots fill in every field: they get the same answer as people, and nothing is sent
    if (req.body?.[BOOKING_HONEYPOT]) {
      res.status(202).json({ sent: true });
      return;
    }

    const parsed = bookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request", fields: parsed.error.issues.map((issue) => issue.path.join(".")) });
      return;
    }
    const request = parsed.data;

    if (isStayTaken(await loadFullPeriods(availability, requests), request.place, request.from, request.to)) {
      res.status(409).json({ error: "These dates are taken" });
      return;
    }

    const [pricing, info] = await Promise.all([site.pricing.get(), site.info.get()]);
    const estimate = quoteStay(pricing, offerFor(request.place, request.guests), request.from, request.to)?.total ?? null;
    await requests.add(request, estimate);

    // The request is safe from here on: an email that fails must not make the visitor send it again
    const emails = [mailer.send({ to: request.email, replyTo: to ?? info.email, ...receiptEmail(request, info.phone, siteName) })];
    if (to) emails.push(mailer.send({ to, replyTo: request.email, ...bookingEmail(request, estimate, siteName) }));
    for (const result of await Promise.allSettled(emails)) {
      if (result.status === "rejected") console.error("Booking request kept, but an email about it was not sent:", result.reason);
    }
    res.status(202).json({ sent: true });
  };

  router.post(
    "/",
    rateLimit({
      windowMs: 60 * 60 * 1000,
      limit,
      // A mistake in the form or dates taken meanwhile must not lock the visitor out
      skipFailedRequests: true,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: "Too many requests, try again later" },
    }),
    send,
  );
  return router;
};
