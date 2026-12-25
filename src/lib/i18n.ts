import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import fr from "../locales/fr.json";

/** The site is in French only. The back office, legal and sign-in texts are in the locale file, the pages' own texts in the pages. */
i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr } },
  lng: "fr",
  interpolation: { escapeValue: false },
});

export default i18n;
