import { emptyPricing, type Pricing } from "@shared/pricing";
import { defaultSiteInfo, type SiteInfo } from "@shared/site-info";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

export interface Site {
  pricing: Pricing;
  info: SiteInfo;
}

const SiteContext = createContext<Site>({ pricing: emptyPricing(), info: defaultSiteInfo() });

/** The prices and practical details entered in the back office. */
export const useSite = () => useContext(SiteContext);

/** Loads them once for every public page. Until then, or if the API fails: no price and the usual phone number. */
export const SiteProvider = ({ children }: { children: ReactNode }) => {
  const [site, setSite] = useState(useSite());
  useEffect(() => {
    api<Site>("/site").then(setSite, () => {});
  }, []);
  return <SiteContext value={site}>{children}</SiteContext>;
};

/** "06 69 72 72 21" as a link that also works from abroad. */
export const phoneHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "").replace(/^0/, "+33")}`;
