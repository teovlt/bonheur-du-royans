import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Site } from "@/lib/site";

/** The prices and details as saved, to edit them. `undefined` while loading, `null` if the API failed. */
export const useSavedSite = () => {
  const [site, setSite] = useState<Site | null>();
  useEffect(() => {
    api<Site>("/site").then(setSite, () => setSite(null));
  }, []);
  return site;
};
