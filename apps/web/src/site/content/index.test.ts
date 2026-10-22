import { describe, expect, it } from "vitest";
import { SITE_LANGS } from "../languages";
import { getContent } from "./index";

describe("localized site content", () => {
  it("uses translated copy for each language offered by the site", () => {
    const english = getContent("en");

    for (const language of SITE_LANGS.filter((value) => value !== "en")) {
      const content = getContent(language);

      expect(content.meta.siteName).toBe("Mitra");
      expect(content.nav.home, `${language} navigation`).not.toBe(
        english.nav.home,
      );
      expect(content.home.title, `${language} homepage`).not.toBe(
        english.home.title,
      );
      expect(content.about.title, `${language} about page`).not.toBe(
        english.about.title,
      );
      expect(content.services.title, `${language} services page`).not.toBe(
        english.services.title,
      );
      expect(content.contact.title, `${language} contact page`).not.toBe(
        english.contact.title,
      );
      expect(
        content.common.allRightsReserved,
        `${language} shared labels`,
      ).not.toBe(english.common.allRightsReserved);
    }
  });
});
