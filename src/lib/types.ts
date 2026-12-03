export type ModerationStatus = "pending" | "approved" | "archived";

export type TestimonialSource =
  | "form"
  | "x"
  | "linkedin"
  | "producthunt"
  | "manual";

export type MediaType = "none" | "video" | "audio";

export type WidgetLayout = "masonry" | "marquee" | "carousel" | "badge";

export type WidgetTheme = "light" | "dark";

export interface Project {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  accentColor: string;
  createdAt: string;
}

export interface CollectionForm {
  id: string;
  projectId: string;
  slug: string;
  title: string;
  subtitle: string;
  prompts: string[];
  thankYouMessage: string;
  allowVideo: boolean;
  accentColor: string;
  createdAt: string;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  projectId: string;
  formId: string | null;
  status: ModerationStatus;
  featured: boolean;
  source: TestimonialSource;
  sourceUrl: string;
  rating: number;
  quote: string;
  authorName: string;
  authorRole: string;
  authorCompany: string;
  authorHandle: string;
  authorAvatarUrl: string;
  mediaUrl: string;
  mediaType: MediaType;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WidgetConfig {
  projectSlug: string;
  layout: WidgetLayout;
  theme: WidgetTheme;
  accentColor: string;
  radius: number;
  showRatings: boolean;
  showDates: boolean;
  hideBadge: boolean;
  featuredOnly: boolean;
  tag?: string;
}

export interface SocialImportResult {
  source: TestimonialSource;
  sourceUrl: string;
  quote: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorCompany: string;
  authorAvatarUrl: string;
  fetchedLive: boolean;
  note?: string;
}
