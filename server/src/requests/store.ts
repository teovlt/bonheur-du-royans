import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import type { BookingRequest, StoredRequest, TakenPeriod } from "../../../shared/booking.ts";

interface RequestDocument extends Omit<StoredRequest, "id" | "createdAt"> {
  _id: string;
  createdAt: Date;
}

export type RequestChange = Partial<Pick<StoredRequest, "status" | "note" | "agreedPrice">>;

/** What the privacy policy promises: MongoDB deletes a request 3 years after it was sent. */
const KEPT_SECONDS = 3 * 365 * 24 * 60 * 60;

const toRequest = ({ _id, createdAt, ...rest }: RequestDocument): StoredRequest => ({
  id: _id,
  createdAt: createdAt.toISOString(),
  ...rest,
});

/** The booking requests, in the "requests" collection (so they are in every backup). */
export const createRequestStore = (db: Db) => {
  const requests = db.collection<RequestDocument>("requests");

  /** Called once at startup. */
  const prepare = () => requests.createIndex({ createdAt: 1 }, { expireAfterSeconds: KEPT_SECONDS });

  const add = async (request: BookingRequest, estimate: number | null) => {
    const document: RequestDocument = {
      ...request,
      _id: randomUUID(),
      createdAt: new Date(),
      status: "new",
      note: "",
      estimate,
      agreedPrice: null,
    };
    await requests.insertOne(document);
    return toRequest(document);
  };

  const list = async () => (await requests.find().sort({ createdAt: -1 }).toArray()).map(toRequest);

  const get = async (id: string) => {
    const found = await requests.findOne({ _id: id });
    return found && toRequest(found);
  };

  const update = async (id: string, change: RequestChange) => {
    const updated = await requests.findOneAndUpdate({ _id: id }, { $set: change }, { returnDocument: "after" });
    return updated && toRequest(updated);
  };

  const remove = async (id: string) => (await requests.deleteOne({ _id: id })).deletedCount > 0;

  /** The dates of the confirmed stays, without anything about the guests. */
  const confirmedStays = (): Promise<TakenPeriod[]> =>
    requests.find({ status: "confirmed" }).project<TakenPeriod>({ _id: 0, place: 1, from: 1, to: 1 }).toArray();

  return { prepare, add, list, get, update, remove, confirmedStays };
};

export type RequestStore = ReturnType<typeof createRequestStore>;
