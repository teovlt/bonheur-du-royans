import type { TakenPeriod } from "@shared/booking";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

/**
 * The nights already taken: every one for visitors ("/availability"), those blocked by hand for the back office
 * ("/admin/availability"). `undefined` while loading, `null` if the API failed.
 */
export const useTakenPeriods = (path: "/availability" | "/admin/availability") => {
  const [periods, setPeriods] = useState<TakenPeriod[] | null>();
  useEffect(() => {
    api<TakenPeriod[]>(path).then(setPeriods, () => setPeriods(null));
  }, [path]);
  return [periods, setPeriods] as const;
};
