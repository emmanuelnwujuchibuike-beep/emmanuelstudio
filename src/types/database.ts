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
