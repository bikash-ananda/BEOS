import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  isPublicLanguage,
  MESSAGES,
  PUBLIC_LANGUAGES,
  SUPPORTED_LANGUAGES,
  type PublicMessages,
} from "./config";
import MitraChat from "@/components/mitra/MitraChat";
import {
  PublicLanguageProvider,
  usePublicLanguage,
} from "@/components/mitra/PublicLanguageProvider";
import PublicLanguageSwitcher from "@/components/mitra/PublicLanguageSwitcher";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

function visibleCopy(messages: PublicMessages): string[] {
  return [
    ...Object.values(messages.brand),
    ...Object.values(messages.nav),
    ...Object.values(messages.hero),
    messages.language,
    ...Object.values(messages.about),
    ...Object.values(messages.capabilities),
    messages.projects.eyebrow,
    messages.projects.title,
    messages.projects.notice,
    messages.projects.direction,
    ...messages.projects.focusAreas,
    messages.services.eyebrow,
    messages.services.title,
    messages.services.description,
    ...messages.services.items.flatMap(({ title, description }) => [title, description]),
    messages.solutions.eyebrow,
    messages.solutions.title,
    messages.solutions.description,
    ...messages.solutions.items.flatMap(({ title, description }) => [title, description]),
    messages.industries.eyebrow,
    messages.industries.title,
    messages.industries.description,
    ...messages.industries.items,
    messages.technology.eyebrow,
    messages.technology.title,
    messages.technology.description,
    ...messages.technology.items,
    messages.technology.productNote,
    messages.process.eyebrow,
    messages.process.title,
    messages.process.description,
    ...messages.process.steps.flatMap(({ title, description }) => [title, description]),
    ...Object.values(messages.products),
    ...Object.values(messages.support),
    ...Object.values(messages.resources),
    ...Object.values(messages.trust),
    ...Object.values(messages.enquiry),
    messages.team.eyebrow,
    messages.team.title,
    messages.team.description,
    ...Object.values(messages.team.roles),
    ...Object.values(messages.innovation),
    ...Object.values(messages.footer),
    ...Object.values(messages.chat),
  ];
}

function LanguageProbe() {
  const { messages } = usePublicLanguage();
  return <h1>{messages.hero.title}</h1>;
}

function PublicPageProbe() {
  return (
    <PublicLanguageProvider>
      <PublicLanguageSwitcher />
      <LanguageProbe />
      <MitraChat />
    </PublicLanguageProvider>
  );
}

describe("public language catalogs", () => {
  it("provides complete, non-fallback public copy for all 13 languages", () => {
    expect(PUBLIC_LANGUAGES).toEqual(SUPPORTED_LANGUAGES);
    expect(isPublicLanguage("unknown")).toBe(false);

    const englishCopy = visibleCopy(MESSAGES.en);

    for (const language of PUBLIC_LANGUAGES) {
      expect(isPublicLanguage(language)).toBe(true);
      const localizedCopy = visibleCopy(MESSAGES[language]);

      expect(localizedCopy).toHaveLength(englishCopy.length);
      expect(localizedCopy.every((text) => text.trim().length > 0)).toBe(true);
      expect(localizedCopy.join(" ")).not.toMatch(/Bikash Engineering|BEOS/i);

      if (language === "en") continue;

      const localizedSections = [
        MESSAGES[language].brand.subtitle,
        MESSAGES[language].nav.home,
        MESSAGES[language].hero.title,
        MESSAGES[language].about.text,
        MESSAGES[language].capabilities.title,
        MESSAGES[language].projects.notice,
        MESSAGES[language].services.description,
        MESSAGES[language].solutions.description,
        MESSAGES[language].industries.description,
        MESSAGES[language].technology.description,
        MESSAGES[language].process.description,
        MESSAGES[language].products.availability,
        MESSAGES[language].support.terms,
        MESSAGES[language].resources.notice,
        MESSAGES[language].trust.description,
        MESSAGES[language].enquiry.privacy,
        MESSAGES[language].team.description,
        MESSAGES[language].innovation.text,
        MESSAGES[language].footer.rights,
        MESSAGES[language].chat.privacyNotice,
      ];
      const englishSections = [
        MESSAGES.en.brand.subtitle,
        MESSAGES.en.nav.home,
        MESSAGES.en.hero.title,
        MESSAGES.en.about.text,
        MESSAGES.en.capabilities.title,
        MESSAGES.en.projects.notice,
        MESSAGES.en.services.description,
        MESSAGES.en.solutions.description,
        MESSAGES.en.industries.description,
        MESSAGES.en.technology.description,
        MESSAGES.en.process.description,
        MESSAGES.en.products.availability,
        MESSAGES.en.support.terms,
        MESSAGES.en.resources.notice,
        MESSAGES.en.trust.description,
        MESSAGES.en.enquiry.privacy,
        MESSAGES.en.team.description,
        MESSAGES.en.innovation.text,
        MESSAGES.en.footer.rights,
        MESSAGES.en.chat.privacyNotice,
      ];
      localizedSections.forEach((text, index) => {
        expect(text, `${language} public section ${index}`).not.toBe(
          englishSections[index],
        );
      });

      expect(MESSAGES[language].services.items).toHaveLength(10);
      expect(MESSAGES[language].solutions.items).toHaveLength(6);
      expect(MESSAGES[language].industries.items).toHaveLength(7);
      expect(MESSAGES[language].technology.items).toHaveLength(10);
      expect(MESSAGES[language].process.steps).toHaveLength(6);
      expect(MESSAGES[language].projects.focusAreas).toHaveLength(12);
    }
  });

  it("updates the page and chat together and persists the selected language", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PublicPageProbe />);
    const pageSwitcher = screen.getByRole("combobox", { name: "Languages" });
    expect(within(pageSwitcher).getAllByRole("option")).toHaveLength(13);

    await user.selectOptions(pageSwitcher, "ja");
    expect(
      await screen.findByRole("heading", { name: MESSAGES.ja.hero.title }),
    ).toBeVisible();
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("ja");
      expect(document.documentElement.dir).toBe("ltr");
    });

    await user.click(screen.getByRole("button", { name: MESSAGES.ja.chat.open }));
    const chatDialog = screen.getByRole("dialog", {
      name: MESSAGES.ja.chat.title,
    });
    const chatSwitcher = within(chatDialog).getByRole("combobox", {
      name: MESSAGES.ja.chat.language,
    });
    expect(within(chatSwitcher).getAllByRole("option")).toHaveLength(13);
    expect(within(chatDialog).getByText(MESSAGES.ja.chat.privacyNotice)).toBeVisible();

    await user.selectOptions(chatSwitcher, "de");
    expect(
      await screen.findByRole("heading", { name: MESSAGES.de.hero.title }),
    ).toBeVisible();
    expect(
      await screen.findByRole("dialog", { name: MESSAGES.de.chat.title }),
    ).toBeVisible();
    expect(window.localStorage.getItem("mitra-public-language")).toBe("de");

    await user.selectOptions(chatSwitcher, "ar");
    expect(
      await screen.findByRole("heading", { name: MESSAGES.ar.hero.title }),
    ).toBeVisible();
    expect(
      await screen.findByRole("dialog", { name: MESSAGES.ar.chat.title }),
    ).toBeVisible();
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("ar");
      expect(document.documentElement.dir).toBe("rtl");
    });
    expect(window.localStorage.getItem("mitra-public-language")).toBe("ar");

    unmount();
    render(<PublicPageProbe />);
    expect(
      await screen.findByRole("heading", { name: MESSAGES.ar.hero.title }),
    ).toBeVisible();
    await waitFor(() =>
      expect(document.documentElement.dir).toBe("rtl"),
    );
  });

  it("keeps language switching available when browser storage is blocked", async () => {
    const user = userEvent.setup();
    const storageWrite = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("Storage is unavailable", "SecurityError");
      });

    try {
      render(<PublicPageProbe />);
      await user.selectOptions(
        screen.getByRole("combobox", { name: "Languages" }),
        "de",
      );

      expect(
        await screen.findByRole("heading", { name: MESSAGES.de.hero.title }),
      ).toBeVisible();
    } finally {
      storageWrite.mockRestore();
    }
  });
});
