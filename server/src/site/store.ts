import type { Db } from "mongodb";
import { z } from "zod";
import { emptyPricing, findOverlap, offerIds, type Pricing, pricingLimits, yearDays } from "../../../shared/pricing.ts";
import { defaultSiteInfo, SITE_INFO_MAX, type SiteInfo } from "../../../shared/site-info.ts";

const amount = z.number().min(0).max(pricingLimits.price);
const price = amount.nullable();
const id = z.string().regex(/^[a-z0-9-]{1,40}$/);
const name = z.string().trim().min(1).max(pricingLimits.name);
const monthDay = z.string().refine((day) => yearDays.includes(day), "must be a day (MM-DD)");
const isUnique = (items: { id: string }[]) => new Set(items.map((item) => item.id)).size === items.length;

export const pricingSchema: z.ZodType<Pricing> = z.strictObject({
  seasons: z
    .array(
      z.strictObject({
        id,
        name,
        ranges: z.array(z.strictObject({ from: monthDay, to: monthDay })).max(pricingLimits.ranges),
        note: z.string().trim().max(pricingLimits.note),
      }),
    )
    .min(1)
    .max(pricingLimits.seasons)
    .refine(isUnique, "ids must be different")
    .refine((seasons) => findOverlap(seasons) === null, "periods must not overlap"),
  prices: z.record(z.enum(offerIds), z.record(id, z.strictObject({ night: price, weekend: price, week: price }))),
  extras: z
    .array(z.strictObject({ id, name, unit: z.string().trim().max(pricingLimits.name), price: amount }))
    .max(pricingLimits.extras)
    .refine(isUnique, "ids must be different"),
});

const text = z.string().trim().max(SITE_INFO_MAX);
export const siteInfoSchema: z.ZodType<SiteInfo> = z.strictObject({
  phone: text.min(6),
  email: z.email().max(SITE_INFO_MAX),
  arrivalFrom: text,
  departureBefore: text,
  pets: text,
});

interface ValueDocument<T> {
  _id: string;
  value: T;
}

/** The price list and the practical details, two documents of the "settings" collection (so they are in every backup). */
export const createSiteStore = (db: Db) => {
  const setting = <T>(documentId: string, initial: () => T) => {
    const settings = db.collection<ValueDocument<T>>("settings");
    return {
      get: async (): Promise<T> => ((await settings.findOne({ _id: documentId } as never)) as ValueDocument<T> | null)?.value ?? initial(),
      save: async (value: T) => {
        await settings.updateOne({ _id: documentId } as never, { $set: { value } } as never, { upsert: true });
        return value;
      },
    };
  };
  return { pricing: setting("pricing", emptyPricing), info: setting("info", defaultSiteInfo) };
};

export type SiteStore = ReturnType<typeof createSiteStore>;
