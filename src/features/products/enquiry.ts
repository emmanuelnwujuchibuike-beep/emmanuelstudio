/**
 * The enquiry journey, prepared for Part 08's form: what each offering will
 * ask (products.enquiry_fields) and a link that carries the offering and the
 * visitor's choices there. Plain data, safe in server and client code.
 */
export const enquiryFieldLabels: Record<string, string> = {
  business_name: "Your business name",
  business_type: "What kind of business it is",
  website_requirements: "What the website needs to do",
  existing_website: "Your current website, if you have one",
  video_concepts: "Ideas or goals for each video",
  brand_assets: "Your logo, colours and other brand files",
  campaign_period: "When you would like the campaign to run",
  target_audience: "Who you want to reach",
  special_requirements: "Anything else I should know",
};

export const ENQUIRY_PATH = "/start-a-project";

/** e.g. /start-a-project?offering=website-videos-promotion&options=<id>,<id> */
export function enquiryHref(slug: string, options: Iterable<string> = []): string {
  const params = new URLSearchParams({ offering: slug });
  const chosen = [...options];
  if (chosen.length) params.set("options", chosen.join(","));
  return `${ENQUIRY_PATH}?${params}`;
}
