/**
 * Supabase database types.
 *
 * Mirrors supabase/migrations (same shape as `supabase gen types` output).
 * Regenerate after schema changes:
 *   npx supabase gen types typescript --project-id <project-ref> > src/types/database.ts
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type BrandSettingsRow = {
  id: string;
  brand_name: string;
  studio_name: string | null;
  tagline: string | null;
  professional_title: string | null;
  short_description: string | null;
  about_description: string | null;
  logo_url: string | null;
  logo_light_url: string | null;
  logo_dark_url: string | null;
  favicon_url: string | null;
  profile_image_url: string | null;
  primary_email: string | null;
  business_email: string | null;
  phone_number: string | null;
  whatsapp_number: string | null;
  location: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  instagram_url: string | null;
  twitter_url: string | null;
  facebook_url: string | null;
  youtube_url: string | null;
  default_currency: string;
  locale: string;
  timezone: string;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string[];
  og_image_url: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
};

type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// ---- Part 07: the product catalogue (20261212120000_product_catalogue.sql) ----
/** A catalogue table: inserts and updates are admin-only (RLS), so kept loose. */
type CatalogueTable<R> = { Row: R; Insert: Partial<R>; Update: Partial<R>; Relationships: [] };
type Stamps = { created_at: string; updated_at: string };

type ProductCategoryRow = Stamps & {
  id: string; slug: string; name: string; description: string | null;
  sort_order: number; published: boolean; updated_by: string | null;
};
/** Part 09: service pages. Content only; prices live in the catalogue. */
export type HireEngagementTypeId = "hourly" | "weekly" | "monthly" | "fixed-duration" | "custom";
export type HireEngagementTypeRow = Stamps & { id: HireEngagementTypeId; label: string; description: string; enabled: boolean; sort_order: number; updated_by: string | null };
export type HirePackageRow = Stamps & {
  id: string;
  slug: string;
  title: string;
  summary: string;
  work_type: "new-product" | "platform-upgrade" | "maintenance" | "ongoing-development" | "technical-support" | "custom";
  engagement_type: HireEngagementTypeId;
  category_slugs: string[];
  price_mode: "fixed" | "range" | "from" | "quote";
  price_min: number | null;
  price_max: number | null;
  currency: string | null;
  billing: "hour" | "day" | "week" | "month" | "engagement";
  duration_unit: "hour" | "day" | "week" | "month";
  duration_min: number | null;
  duration_max: number | null;
  included_hours: number | null;
  hours_per: "day" | "week" | "month" | "engagement" | null;
  responsibilities: string[];
  availability: "open" | "limited" | "closed";
  terms: string | null;
  project_slugs: string[];
  service_slugs: string[];
  featured: boolean;
  published: boolean;
  sort_order: number;
  updated_by: string | null;
};
export type CommercialSettingsRow = Stamps & { id: number; default_deposit_percent: number; deposit_after_preview: boolean; reservation_hours: number; preview_watermark: boolean; updated_by: string | null };
export type ServiceRow = Stamps & {
  id: string;
  slug: string;
  title: string;
  verb: "Build" | "Improve" | "Promote" | "Advise";
  situation: string;
  summary: string;
  problems: string[];
  deliverables: string[];
  capabilities: string[];
  audiences: string[];
  engagements: string[];
  process: Json;
  faqs: Json;
  project_slugs: string[];
  product_slugs: string[];
  pathways: string[];
  primary_pathway: string;
  featured: boolean;
  sort_order: number;
  published: boolean;
  seo_title: string | null;
  seo_description: string | null;
  updated_by: string | null;
};

type ProductRow = Stamps & {
  id: string; slug: string; kind: "product" | "bundle";
  offering_type: "website" | "web-application" | "ecommerce" | "motion-graphics" | "branding" | "upgrade" | "maintenance" | "custom" | "bundle" | "other";
  category_id: string | null; name: string; tagline: string | null; summary: string; description: string | null;
  included: string[]; deliverables: string[]; exclusions: string[]; process: Json; faqs: Json;
  timeline: string | null; payment_terms: string | null; example_slugs: string[]; cover_key: string | null;
  enquiry_fields: string[]; availability: "available" | "limited" | "unavailable" | "enquiry";
  slots_total: number | null; slots_remaining: number | null; available_until: string | null;
  featured: boolean; recommended: boolean; sort_order: number; published: boolean; updated_by: string | null;
};
type ProductPricingRow = Stamps & {
  product_id: string;
  model: "fixed" | "starting" | "subscription" | "hourly" | "monthly" | "custom-quote" | "enquiry-only";
  amount: number | null; currency: string | null; original_amount: number | null;
  interval_label: string | null; note: string | null; public: boolean; updated_by: string | null;
};
type ProductPricingPrivateRow = Stamps & { product_id: string; internal_cost: number | null; notes: string | null; updated_by: string | null };
type ProductMediaRow = { id: string; product_id: string; kind: "image" | "video"; media_key: string | null; path: string | null; alt: string; sort_order: number; created_at: string };
type PricedExtraRow = { id: string; product_id: string; name: string; description: string | null; amount: number | null; currency: string | null; sort_order: number; created_at: string };
type PackageComponentRow = Stamps & {
  id: string; package_id: string; sort_order: number;
  category: "website" | "web-application" | "ecommerce" | "motion-graphics" | "branding" | "promotion" | "maintenance" | "consulting" | "other";
  name: string; description: string | null; quantity: number; specification: Json;
  inclusion: "included" | "optional"; additional_amount: number | null; currency: string | null;
  depends_on: string | null; linked_product_id: string | null;
};
type PromotionPlacementRow = Stamps & { id: string; slug: string; name: string; description: string | null; formats: string[]; operational: boolean; sort_order: number };
type PromotionConfigRow = Stamps & {
  id: string; component_id: string; duration_days: number; starts_on: string | null; ends_on: string | null;
  formats: string[]; submission_requirements: string[]; targeting: string[];
  approval_process: string | null; reporting: string | null;
  status: "draft" | "scheduled" | "active" | "completed" | "paused";
};
type AudienceStatRow = Stamps & { id: string; platform: string; label: string; value: string; source: string | null; verified_on: string; approved: boolean; sort_order: number };

// ---- Part 11: inquiries and bookings (20261215120000_inquiries_bookings.sql) ----
export type InquiryRow = Stamps & {
  id: string; reference: string;
  kind: "project" | "hire" | "collaboration" | "improvement" | "video";
  status: "received" | "in_review" | "awaiting_customer" | "responded" | "accepted" | "declined" | "closed" | "archived";
  name: string; email: string; phone: string | null; organisation: string | null;
  product_id: string | null; selected_options: string[]; hire_package_id: string | null; engagement_type: string | null; service_slug: string | null;
  details: Json; budget_min: number | null; budget_max: number | null; currency: string | null; price_snapshot: Json | null;
  access_token_hash: string; access_expires_at: string; idempotency_key: string; source_ip_hash: string | null; updated_by: string | null;
};
export type InquiryEventRow = {
  id: number; inquiry_id: string; kind: "status" | "note" | "update" | "email" | "payment" | "system"; visibility: "internal" | "customer";
  body: string | null; from_status: string | null; to_status: string | null; actor: string | null; created_at: string;
};
export type InquiryFileRow = {
  id: string; inquiry_id: string; purpose: "customer" | "preview" | "final"; bucket: "inquiry-uploads" | "production-files";
  path: string; name: string; size_bytes: number; mime: string; created_at: string; created_by: string | null;
};
export type ProductionSlotRow = Stamps & { id: string; starts_on: string; days: number; capacity: number; blocked: boolean; note: string | null; updated_by: string | null };
export type VideoBookingRow = Stamps & {
  inquiry_id: string; slot_id: string | null; state: string; reserved_until: string | null;
  agreed_total: number | null; currency: string | null; deposit_percent: number | null; deposit_amount: number | null;
  revision_rounds: number | null; payment_terms: string | null; updated_by: string | null;
};
export type PaymentRow = {
  id: string; inquiry_id: string; kind: "deposit" | "balance"; amount: number; currency: string; reference: string | null;
  method: "manual"; status: "recorded" | "verified" | "rejected"; note: string | null;
  recorded_at: string; recorded_by: string | null; verified_at: string | null; verified_by: string | null;
};
export type PortfolioProjectRow = {
  id: string; slug: string; title: string; description: string; kind: string; category: string;
  motion_categories: string[]; classification: "demonstration" | "commissioned" | "own-product";
  status: "draft" | "published" | "archived"; year: number | null; tools: string[];
  featured_order: number | null; homepage_order: number | null; sort_order: number;
  cover: Json; videos: Json; story: Json | null; film: Json | null; features: Json; screens: Json;
  preview: Json | null; related_slugs: string[]; seo: Json;
  created_at: string; updated_at: string; updated_by: string | null;
};
export type SiteContentKey = "homepage" | "navigation" | "footer" | "pages" | "seo" | "link-hub";
export type SiteContentRow = { key: SiteContentKey; published: boolean; content: Json; created_at: string; updated_at: string; updated_by: string | null };
export type LinkHubEventRow = {
  id: number;
  at: string;
  kind: "view" | "click" | "handoff";
  link_id: string | null;
  visitor: string;
  referrer: string;
  device: "mobile" | "tablet" | "desktop";
};

export type AdminActivityRow = {
  id: number; at: string; actor: string | null; entity: string; entity_id: string | null;
  action: "created" | "updated" | "published" | "unpublished" | "archived" | "deleted" | "price_changed";
  label: string | null; detail: Json;
};
type Rel<C extends string, T extends string> = { foreignKeyName: string; columns: [C]; isOneToOne: false; referencedRelation: T; referencedColumns: ["id"] };

type BrandSettingsInsert = Optional<
  BrandSettingsRow,
  | "id"
  | "studio_name"
  | "tagline"
  | "professional_title"
  | "short_description"
  | "about_description"
  | "logo_url"
  | "logo_light_url"
  | "logo_dark_url"
  | "favicon_url"
  | "profile_image_url"
  | "primary_email"
  | "business_email"
  | "phone_number"
  | "whatsapp_number"
  | "location"
  | "website_url"
  | "linkedin_url"
  | "github_url"
  | "instagram_url"
  | "twitter_url"
  | "facebook_url"
  | "youtube_url"
  | "default_currency"
  | "locale"
  | "timezone"
  | "seo_title"
  | "seo_description"
  | "seo_keywords"
  | "og_image_url"
  | "published"
  | "created_at"
  | "updated_at"
  | "updated_by"
>;

type PortfolioVideoRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  classification: "demonstration" | "commissioned" | "own-product";
  year: number | null;
  video_path: string;
  video_type: string;
  poster_path: string;
  width: number;
  height: number;
  duration_seconds: number | null;
  featured: boolean;
  published: boolean;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
};

export interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: { user_id: string; note: string | null; created_at: string };
        Insert: { user_id: string; note?: string | null; created_at?: string };
        Update: { user_id?: string; note?: string | null; created_at?: string };
        Relationships: [];
      };
      brand_settings: {
        Row: BrandSettingsRow;
        Insert: BrandSettingsInsert;
        Update: Partial<BrandSettingsRow>;
        Relationships: [];
      };
      portfolio_videos: {
        Row: PortfolioVideoRow;
        Insert: Optional<
          PortfolioVideoRow,
          "id" | "year" | "duration_seconds" | "featured" | "published" | "created_at" | "updated_at" | "updated_by"
        >;
        Update: Partial<PortfolioVideoRow>;
        Relationships: [];
      };
      hire_engagement_types: CatalogueTable<HireEngagementTypeRow>;
      hire_packages: CatalogueTable<HirePackageRow>;
      commercial_settings: CatalogueTable<CommercialSettingsRow>;
      product_categories: CatalogueTable<ProductCategoryRow>;
      products: CatalogueTable<ProductRow>;
      product_pricing: CatalogueTable<ProductPricingRow>;
      product_pricing_private: CatalogueTable<ProductPricingPrivateRow>;
      product_media: CatalogueTable<ProductMediaRow>;
      product_variants: CatalogueTable<PricedExtraRow>;
      product_upgrades: CatalogueTable<PricedExtraRow>;
      package_components: CatalogueTable<PackageComponentRow>;
      promotion_placements: CatalogueTable<PromotionPlacementRow>;
      promotion_configs: CatalogueTable<PromotionConfigRow>;
      promotion_config_placements: CatalogueTable<{ config_id: string; placement_id: string }>;
      audience_stats: CatalogueTable<AudienceStatRow>;
      inquiries: Omit<CatalogueTable<InquiryRow>, "Relationships"> & { Relationships: [Rel<"product_id", "products">, Rel<"hire_package_id", "hire_packages">] };
      inquiry_events: CatalogueTable<InquiryEventRow>;
      inquiry_files: CatalogueTable<InquiryFileRow>;
      production_slots: CatalogueTable<ProductionSlotRow>;
      video_bookings: Omit<CatalogueTable<VideoBookingRow>, "Relationships"> & {
        Relationships: [Rel<"slot_id", "production_slots">, Omit<Rel<"inquiry_id", "inquiries">, "isOneToOne"> & { isOneToOne: true }];
      };
      payments: CatalogueTable<PaymentRow>;
      services: CatalogueTable<ServiceRow>;
      portfolio_projects: CatalogueTable<PortfolioProjectRow>;
      site_content: CatalogueTable<SiteContentRow>;
      admin_activity: { Row: AdminActivityRow; Insert: never; Update: never; Relationships: [] };
      link_hub_events: {
        Row: LinkHubEventRow;
        Insert: { kind: LinkHubEventRow["kind"]; link_id?: string | null; visitor: string; referrer: string; device: LinkHubEventRow["device"]; at?: string };
        Update: never;
        Relationships: [];
      };
      brand_settings_audit: {
        Row: {
          id: number;
          brand_settings_id: string;
          action: "insert" | "update" | "delete";
          published: boolean;
          actor: string | null;
          changed_fields: string[];
          changes: Json;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin_member: { Args: Record<PropertyKey, never>; Returns: boolean };
      product_is_public: { Args: { pid: string }; Returns: boolean };
      publish_brand_settings: { Args: Record<PropertyKey, never>; Returns: BrandSettingsRow };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
