import type { Db } from "mongodb";
import { z } from "zod";
import { isDay, placeIds, type TakenPeriod } from "../../../shared/booking.ts";

const day = z.string().refine(isDay, "must be a day (YYYY-MM-DD)");

export const takenPeriodsSchema = z
  .array(z.strictObject({ place: z.enum(placeIds), from: day, to: day }).refine(({ from, to }) => from < to, "must end after it starts"))
  .max(1000);

interface AvailabilityDocument {
  _id: string;
  periods: TakenPeriod[];
}

const DOCUMENT_ID = "availability";

/** The nights already taken, one document of the "settings" collection (so it is in every backup). */
export const createAvailabilityStore = (db: Db) => {
  const settings = db.collection<AvailabilityDocument>("settings");

  const get = async (): Promise<TakenPeriod[]> => (await settings.findOne({ _id: DOCUMENT_ID }))?.periods ?? [];

  const save = async (periods: TakenPeriod[]) => {
    await settings.replaceOne({ _id: DOCUMENT_ID }, { periods }, { upsert: true });
    return get();
  };

  return { get, save };
};

export type AvailabilityStore = ReturnType<typeof createAvailabilityStore>;
