import { DEFAULT_LANG, type SiteLang } from "../languages";
import { MESSAGES } from "@/i18n/config";
import { ar } from "./ar";
import { de } from "./de";
import { en } from "./en";
import { hi } from "./hi";
import { ne } from "./ne";
import type { DeepPartial, SiteContent } from "./types";
import { zh } from "./zh";

const TRANSLATIONS: Record<SiteLang, DeepPartial<SiteContent>> = {
  en: {},
  ne,
  hi,
  ar,
  zh,
  de,
  ja: {},
  ko: {},
  ru: {},
  fr: {},
  es: {},
  it: {},
  pt: {},
};

function merge<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(over)) return base;
    return base.map((item, index) => merge(item, over[index])) as unknown as T;
  }
  if (typeof base === "object" && base !== null) {
    const source = over as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(base)) {
      result[key] = merge((base as Record<string, unknown>)[key], source[key]);
    }
    return result as T;
  }
  return (typeof over === typeof base ? over : base) as T;
}

const cache = new Map<SiteLang, SiteContent>();

function publicCopyFor(lang: SiteLang): DeepPartial<SiteContent> {
  const messages = MESSAGES[lang];
  const serviceIndexes: Record<string, number> = {
    civil: 0,
    electrical: 1,
    electronics: 2,
    mechanical: 3,
    iot: 5,
    research: 9,
    "software-it": 6,
  };
  const serviceItems = en.services.items.map((service) => {
    const translated = messages.services.items[serviceIndexes[service.slug]];
    return translated
      ? {
          title: translated.title,
          summary: translated.description,
        }
      : {};
  });
  const process = messages.process.steps.slice(0, en.home.process.length);
  const solutions = messages.solutions.items.slice(0, en.home.why.length);
  const industryNames = messages.industries.items;

  return {
    meta: {
      siteName: "Mitra",
      tagline: messages.hero.eyebrow,
      description: messages.hero.description,
    },
    nav: {
      home: messages.nav.home,
      about: messages.nav.about,
      services: messages.nav.services,
      global: messages.nav.support,
      industries: messages.nav.industries,
      projects: messages.nav.projects,
      team: messages.nav.team,
      contact: messages.nav.contact,
    },
    common: {
      menu: messages.nav.menu,
      closeMenu: messages.chat.close,
      language: messages.language,
      talkToEngineer: messages.enquiry.emailLink,
      learnMore: messages.common.learnMore,
      viewAllServices: messages.common.viewAll,
      backToServices: messages.nav.services,
      capabilitiesTitle: messages.capabilities.title,
      startProject: messages.enquiry.title,
      staffSignIn: messages.nav.login,
      allRightsReserved: messages.footer.rights,
    },
    home: {
      eyebrow: messages.hero.eyebrow,
      title: messages.hero.title,
      lead: messages.hero.description,
      pillars: messages.about.mission
        ? [
            { title: messages.about.missionLabel, text: messages.about.mission },
            { title: messages.about.visionLabel, text: messages.about.vision },
            {
              title: messages.innovation.title,
              text: messages.innovation.text,
            },
          ]
        : [],
      servicesTitle: messages.services.title,
      servicesLead: messages.services.description,
      whyTitle: messages.solutions.title,
      why: solutions.map((item) => ({
        title: item.title,
        text: item.description,
      })),
      processTitle: messages.process.title,
      process: process.map((step) => ({
        title: step.title,
        text: step.description,
      })),
      globalTitle: messages.support.title,
      globalText: messages.support.description,
      ctaTitle: messages.contact.title,
      ctaText: messages.contact.text,
    },
    about: {
      title: messages.about.title,
      lead: messages.about.text,
      storyTitle: messages.about.eyebrow,
      story: [messages.about.mission, messages.about.vision],
      valuesTitle: messages.about.missionLabel,
      values: [
        {
          title: messages.about.missionLabel,
          text: messages.about.mission,
        },
        {
          title: messages.about.visionLabel,
          text: messages.about.vision,
        },
        {
          title: messages.innovation.title,
          text: messages.innovation.text,
        },
        {
          title: messages.trust.title,
          text: messages.trust.proof,
        },
      ],
      locationTitle: messages.trust.location,
      locationText: messages.trust.description,
    },
    services: {
      title: messages.services.title,
      lead: messages.services.description,
      items: serviceItems,
    },
    global: {
      title: messages.support.title,
      lead: messages.support.description,
      modelsTitle: messages.process.title,
      models: process.slice(0, en.global.models.length).map((step) => ({
        title: step.title,
        text: step.description,
      })),
      whatTitle: messages.services.title,
      what: messages.services.items
        .slice(0, en.global.what.length)
        .map((item) => item.title),
      hoursTitle: messages.support.eyebrow,
      hoursText: messages.support.terms,
      securityTitle: messages.trust.title,
      securityText: messages.trust.proof,
      ctaTitle: messages.enquiry.title,
      ctaText: messages.enquiry.description,
    },
    industries: {
      title: messages.industries.title,
      lead: messages.industries.description,
      items: industryNames.map((title) => ({ title, text: title })),
    },
    projects: {
      title: messages.projects.title,
      lead: messages.sections.projectsDescription,
      emptyTitle: messages.projects.direction,
      emptyText: messages.projects.notice,
    },
    contact: {
      title: messages.enquiry.title,
      lead: messages.enquiry.description,
      form: {
        name: messages.enquiry.name,
        email: messages.enquiry.email,
        company: messages.enquiry.company,
        need: messages.enquiry.project,
        needOptions: messages.services.items
          .slice(0, en.contact.form.needOptions.length)
          .map((item) => item.title),
        message: messages.enquiry.project,
        submit: messages.enquiry.submit,
        privacy: messages.enquiry.privacy,
      },
      directTitle: messages.trust.title,
      locationLabel: messages.nav.company,
      locationValue: messages.trust.location,
      emailLabel: messages.enquiry.email,
      responseNote: messages.enquiry.description,
    },
    footer: {
      about: messages.hero.description,
      servicesTitle: messages.nav.services,
      companyTitle: messages.nav.company,
      contactTitle: messages.nav.contact,
    },
  };
}

export function getContent(lang: SiteLang): SiteContent {
  const cached = cache.get(lang);
  if (cached) return cached;
  const value =
    lang === DEFAULT_LANG
      ? en
      : merge<SiteContent>(en, {
          ...TRANSLATIONS[lang],
          ...publicCopyFor(lang),
        });
  cache.set(lang, value);
  return value;
}

export type { SiteContent };

