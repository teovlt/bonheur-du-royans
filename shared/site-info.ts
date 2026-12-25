/**
 * The practical details the owners keep up to date in /admin/infos. An empty field is left out of the site, except
 * the phone and the email, which it always needs.
 */
export const siteInfoFields = ["phone", "email", "arrivalFrom", "departureBefore", "pets"] as const;
export type SiteInfoField = (typeof siteInfoFields)[number];
export type SiteInfo = Record<SiteInfoField, string>;

export const SITE_INFO_MAX = 300;

export const defaultSiteInfo = (): SiteInfo => ({
  phone: "06 69 72 72 21",
  email: "lebonheurduroyans@gmail.com",
  arrivalFrom: "",
  departureBefore: "",
  pets: "",
});
