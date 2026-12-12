/**
 * What each pathway asks, as plain data. The form draws its steps from these
 * lists and the server builds its validation from the same lists, so the two
 * can never disagree. Kinds stay separate: each has its own questions and is
 * stored as its own kind of inquiry.
 */
import { workTypeOrder, workTypes } from "@/features/hiring/budget";
import { motionCategories } from "@/features/projects/categories";

export type InquiryKind = "project" | "hire" | "collaboration" | "improvement" | "video";

export type FieldType = "text" | "email" | "tel" | "url" | "textarea" | "select" | "radio" | "checkboxes" | "number" | "date";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  options?: readonly string[];
  max?: number;
  placeholder?: string;
  /** Only asked when another answer matches. */
  showIf?: { field: string; is: readonly string[] };
}

export interface Step {
  id: string;
  title: string;
  /** Fields drawn by the form itself rather than from this list. */
  special?: readonly ("offering" | "package" | "budget" | "slot" | "files" | "offeringFields")[];
  fields: readonly Field[];
}

const timeline = ["As soon as possible", "Within a month", "In one to three months", "In three to six months", "I’m flexible"] as const;

export const contactStep: Step = {
  id: "contact",
  title: "How to reach you",
  fields: [
    { name: "name", label: "Your name", type: "text", required: true, max: 120 },
    { name: "email", label: "Email", type: "email", required: true, max: 254, hint: "Your reference and updates go here." },
    { name: "phone", label: "Phone", type: "tel", max: 40 },
    { name: "organisation", label: "Company or organisation", type: "text", max: 160 },
  ],
};

export const projectTypes = [
  "Website",
  "SaaS or web application",
  "E-commerce website",
  "Mobile application",
  "Commercial motion graphics",
  "Commercial video",
  "Custom project",
] as const;

export const improvementNeeds = ["Repair", "Redesign", "Upgrade", "New features", "Maintenance", "Performance", "Security", "Design and usability"] as const;

export const steps: Record<InquiryKind, readonly Step[]> = {
  project: [
    {
      id: "what",
      title: "What you’d like made",
      special: ["offering", "offeringFields"],
      fields: [
        { name: "project_type", label: "Kind of project", type: "select", required: true, options: projectTypes },
        { name: "objectives", label: "What it should achieve", type: "textarea", required: true, max: 3000 },
        { name: "scope", label: "What it should include", type: "textarea", required: true, max: 4000, hint: "Pages, screens, parts of the film: whatever you already know." },
        { name: "features", label: "Features you have in mind", type: "textarea", max: 3000 },
      ],
    },
    {
      id: "when",
      title: "Timing and budget",
      special: ["budget", "files"],
      fields: [
        { name: "timeline", label: "When you’d like to start", type: "select", required: true, options: timeline },
        { name: "deadline", label: "A deadline, if there is one", type: "date" },
      ],
    },
    contactStep,
  ],
  hire: [
    {
      id: "work",
      title: "The work",
      special: ["package"],
      fields: [
        { name: "work_type", label: "Kind of work", type: "select", required: true, options: workTypeOrder.map((id) => workTypes[id].label) },
        { name: "background", label: "About the project", type: "textarea", required: true, max: 4000, hint: "What exists today, and what the team is aiming for." },
        { name: "responsibilities", label: "What you’d like me to take on", type: "textarea", required: true, max: 3000 },
      ],
    },
    {
      id: "period",
      title: "Period and budget",
      special: ["budget"],
      fields: [
        { name: "period_amount", label: "For how long", type: "number", required: true, max: 1000 },
        { name: "period_unit", label: "Counted in", type: "select", required: true, options: ["Hours", "Days", "Weeks", "Months"] },
        { name: "start", label: "When you’d like to start", type: "date" },
        { name: "availability", label: "Your working hours and time zone", type: "text", max: 200 },
        { name: "extra", label: "Anything else", type: "textarea", max: 3000 },
      ],
    },
    contactStep,
  ],
  collaboration: [
    {
      id: "idea",
      title: "The idea",
      fields: [
        { name: "idea", label: "The idea", type: "textarea", required: true, max: 4000 },
        { name: "build", label: "What you want to build", type: "textarea", required: true, max: 3000 },
      ],
    },
    {
      id: "together",
      title: "Working together",
      special: ["files"],
      fields: [
        { name: "their_contribution", label: "What you bring", type: "textarea", required: true, max: 3000 },
        { name: "my_contribution", label: "What you’d like from me", type: "textarea", required: true, max: 3000 },
        { name: "resources", label: "Responsibilities and resources", type: "textarea", max: 3000 },
        { name: "benefits", label: "What each side gains", type: "textarea", required: true, max: 3000 },
        { name: "arrangement", label: "How you see the arrangement", type: "textarea", max: 3000, hint: "No prices, equity or revenue shares are set here: those are agreed in conversation." },
        { name: "links", label: "Links", type: "textarea", max: 2000, hint: "A deck, a site, a demo. One per line." },
        { name: "extra", label: "Anything else", type: "textarea", max: 3000 },
      ],
    },
    { ...contactStep, fields: contactStep.fields.map((f) => (f.name === "organisation" ? { ...f, label: "Organisation or startup", required: true } : f)) },
  ],
  improvement: [
    {
      id: "today",
      title: "What you have",
      fields: [
        { name: "url", label: "Address of the website or app", type: "url", required: true, max: 500, placeholder: "https://" },
        { name: "platform", label: "Platform or technology", type: "text", required: true, max: 200, hint: "WordPress, Shopify, Next.js, a native app… or “not sure”." },
        { name: "current", label: "What it does today", type: "textarea", required: true, max: 3000 },
      ],
    },
    {
      id: "change",
      title: "What should change",
      special: ["files"],
      fields: [
        { name: "needs", label: "What it needs", type: "checkboxes", required: true, options: improvementNeeds },
        { name: "improvements", label: "The improvements you’d like", type: "textarea", required: true, max: 4000 },
        { name: "problems", label: "Problems and limits you’ve hit", type: "textarea", max: 3000 },
        { name: "new_features", label: "The new features", type: "textarea", max: 3000, showIf: { field: "needs", is: ["New features"] } },
        { name: "upkeep", label: "What needs repairing or looking after", type: "textarea", max: 3000, showIf: { field: "needs", is: ["Repair", "Maintenance"] } },
      ],
    },
    {
      id: "when",
      title: "Timing and budget",
      special: ["budget"],
      fields: [{ name: "timeline", label: "When you’d like it done", type: "select", required: true, options: timeline }],
    },
    contactStep,
  ],
  video: [
    {
      id: "film",
      title: "The film",
      special: ["offering"],
      fields: [
        { name: "category", label: "Kind of video", type: "select", required: true, options: motionCategories.map((c) => c.label) },
        { name: "brand", label: "Business or brand name", type: "text", required: true, max: 160 },
        { name: "use", label: "Where and how it will be used", type: "text", required: true, max: 300 },
        { name: "objective", label: "What the campaign should achieve", type: "textarea", required: true, max: 3000 },
        { name: "audience", label: "Who it is for", type: "textarea", required: true, max: 2000 },
      ],
    },
    {
      id: "shape",
      title: "Length, formats and feel",
      fields: [
        { name: "duration", label: "Length", type: "select", required: true, options: ["15 seconds", "30 seconds", "45 seconds", "60 seconds", "90 seconds", "Two minutes or more"] },
        { name: "platforms", label: "Platforms", type: "checkboxes", required: true, options: ["YouTube", "Instagram", "TikTok", "Facebook", "LinkedIn", "Website", "TV or cinema", "Events"] },
        { name: "formats", label: "Formats", type: "checkboxes", required: true, options: ["16:9 widescreen", "9:16 vertical", "1:1 square", "4:5 portrait"] },
        { name: "direction", label: "Creative direction", type: "textarea", max: 3000, hint: "Mood, colours, films you like." },
        { name: "script", label: "Script or key message", type: "textarea", max: 4000 },
        { name: "voiceover", label: "Voice-over", type: "radio", required: true, options: ["No voice-over", "Voice-over needed", "I’ll supply a recording"] },
        { name: "voice_details", label: "The voice you have in mind", type: "textarea", max: 1500, showIf: { field: "voiceover", is: ["Voice-over needed"] } },
        { name: "music", label: "Music and sound", type: "radio", required: true, options: ["Music and sound effects", "Music only", "I’ll supply the music", "No music"] },
        { name: "music_notes", label: "About the music", type: "textarea", max: 1500, showIf: { field: "music", is: ["Music and sound effects", "Music only", "I’ll supply the music"] } },
        { name: "references", label: "Links to references", type: "textarea", max: 2000 },
      ],
    },
    {
      id: "when",
      title: "Slot, deadline and budget",
      special: ["slot", "budget", "files"],
      fields: [{ name: "deadline", label: "Deadline", type: "date" }],
    },
    contactStep,
  ],
};

export const kindLabels: Record<InquiryKind, string> = {
  project: "Paid project",
  hire: "Hire request",
  collaboration: "Collaboration proposal",
  improvement: "Improvement request",
  video: "Commercial video booking",
};

/** Every question of a kind, in order. */
export const fieldsOf = (kind: InquiryKind): Field[] => steps[kind].flatMap((s) => s.fields);

export function visible(field: Field, answers: Record<string, unknown>): boolean {
  if (!field.showIf) return true;
  const value = answers[field.showIf.field];
  const values = Array.isArray(value) ? value : [value];
  return values.some((v) => field.showIf!.is.includes(String(v)));
}

/** Uploads accepted from customers, checked again on the server. */
export const uploadRules = {
  maxFiles: 6,
  maxBytes: 15 * 1024 * 1024,
  types: {
    "image/png": ["png"],
    "image/jpeg": ["jpg", "jpeg"],
    "image/webp": ["webp"],
    "application/pdf": ["pdf"],
    "text/plain": ["txt"],
    "video/mp4": ["mp4"],
    "video/quicktime": ["mov"],
  } as Record<string, string[]>,
};
