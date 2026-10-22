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

export interface WebsiteContentData {
  initialized: boolean;
  teamMembers: WebsiteTeamMember[];
  projects: WebsiteProject[];
}
