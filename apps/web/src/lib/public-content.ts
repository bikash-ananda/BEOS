export type PortfolioStatus = "Running" | "Upcoming" | "Completed";

export interface WebsiteTeamMember {
  id: string;
  name: string;
  position: string;
  department: string;
  specialization: string;
  description: string;
  image?: string;
  imagePosition?: string;
  published?: boolean;
}

export interface WebsiteProject {
  id: string;
  title: string;
  category: string;
  client?: string;
  description: string;
  technologies: string[];
  status: PortfolioStatus;
  image?: string;
  images?: string[];
  imagePosition?: string;
  linkUrl?: string;
  published?: boolean;
}

export interface WebsiteLandingContent {
  heroEyebrow?: string;
  heroTitle?: string;
  heroDescription?: string;
  heroPrimary?: string;
  heroSecondary?: string;
  heroImage?: string;
  logoImage?: string;
  aboutTitle?: string;
  aboutDescription?: string;
  mission?: string;
  vision?: string;
  servicesTitle?: string;
  servicesLead?: string;
  whyTitle?: string;
  processTitle?: string;
  locationTitle?: string;
  locationText?: string;
  ctaTitle?: string;
  ctaText?: string;
  pillars?: WebsiteTextItem[];
  why?: WebsiteTextItem[];
  process?: WebsiteTextItem[];
}

export interface WebsiteTextItem {
  title: string;
  text: string;
}

export interface WebsiteContentData {
  initialized: boolean;
  teamMembers: WebsiteTeamMember[];
  projects: WebsiteProject[];
  landing: WebsiteLandingContent;
}
