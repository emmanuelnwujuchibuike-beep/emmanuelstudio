export type BillingFrequency = "project" | "hour" | "day" | "week" | "month" | "custom";
export type PackageAvailability = "open" | "limited" | "closed";

/** A hiring package. Part 10 maps its database rows to this shape. */
export interface HirePackage {
  id: string;
  name: string;
  description: string;
  /** Null means "price on request"; never invent a figure. */
  price: number | null;
  /** ISO 4217; null uses the brand's default currency. */
  currency: string | null;
  billing: BillingFrequency;
  duration: string | null;
  deliverables: string[];
  availability: PackageAvailability;
  featured: boolean;
  /** Where the package's button goes (defaults to the hiring page). */
  inquiryHref: string;
  /** Scoped individually: invites an inquiry instead of showing a price. */
  customInquiry: boolean;
}
