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
import type { AvailabilityStore } from "../availability/store.ts";
import { escapeHtml, type Mailer } from "../email/mailer.ts";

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

export const bookingEmail = (request: BookingRequest, siteName: string) => {
  const place = findPlace(request.place) as Place;
  const rows = [
    ["Hébergement", `${place.name} (${place.village})`],
    ["Dates", `${sayStay(request.from, request.to)}, ${plural(nightsBetween(request.from, request.to), "nuit")}`],
    ["Voyageurs", String(request.guests)],
    ["Nom", request.name],
    ["Téléphone", request.phone],
    ["E-mail", request.email],
    ["Message", request.message || "(aucun)"],
  ] as const;
  const footer =
    "Répondez à cet e-mail pour écrire au voyageur. Une fois le séjour confirmé, bloquez les dates dans l’administration du site.";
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

interface BookingRouterOptions {
  mailer: Mailer;
  availability: AvailabilityStore;
  /** Where requests go. Unset: they are only logged. */
  to?: string;
  siteName: string;
  /** Requests per visitor IP per hour. */
  limit?: number;
}

/** POST /api/booking: emails the request to CONTACT_EMAIL, with Reply-To set to the visitor. Nothing is booked by itself. */
export const bookingRouter = ({ mailer, availability, to, siteName, limit = 5 }: BookingRouterOptions) => {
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

    if (isStayTaken(await availability.get(), request.place, request.from, request.to)) {
      res.status(409).json({ error: "These dates are taken" });
      return;
    }

    if (!to) {
      console.warn("Booking request received but CONTACT_EMAIL is unset: it was not sent anywhere.", request);
    } else {
      await mailer.send({ to, replyTo: request.email, ...bookingEmail(request, siteName) });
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
