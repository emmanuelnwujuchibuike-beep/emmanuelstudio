export interface ServiceSummary {
  slug: string;
  name: string;
  items: string[];
}

/** Services grouped by the visitor's situation. Part 09 maps rows to this. */
export interface ServiceGroup {
  id: string;
  /** One verb: what happens. */
  verb: string;
  /** The situation the visitor recognises themselves in. */
  situation: string;
  /** Where to see examples, when there are some. */
  link?: { label: string; href: string };
  services: ServiceSummary[];
}
