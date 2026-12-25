import type { TakenPeriod } from "@shared/booking";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

/** The nights already taken. `undefined` while loading, `null` if the API failed. */
export const useTakenPeriods = () => {
  const [periods, setPeriods] = useState<TakenPeriod[] | null>();
  useEffect(() => {
    api<TakenPeriod[]>("/availability").then(setPeriods, () => setPeriods(null));
  }, []);
  return [periods, setPeriods] as const;
};
