import { z } from "zod";
import { destinationOf, emailPattern, phoneDigits, platformInfo, safeHttps } from "./destination";
import { accents, artFocus, linkIcons, linkStyles, linkTypes, overlays, panels, platforms } from "./types";

/*
 * Validation for the stored Link Hub. Runs on the server for every save and
 * again before publishing. Text is plain: angle brackets are refused so no
 * markup can be stored, and destinations go through destinationOf, which only
 * lets https, mailto: and tel: through.
 */

const plain = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}: at most ${max} characters.`)
    .refine((s) => !/[<>]/.test(s), `${label}: angle brackets aren’t allowed.`);

const optionalPlain = (max: number, label: string) => plain(max, label).optional().or(z.literal("").transform(() => undefined));

const mediaRef = z
  .string()
  .trim()
  .regex(/^(builtin:[a-z0-9-]{1,60}|storage:[A-Za-z0-9._\-/]{1,300}|\/media\/[A-Za-z0-9._\-/]{1,200}|https:\/\/[^\s"'<>]{1,500})$/, "Choose a picture from the media library.");
const optionalMedia = mediaRef.optional().or(z.literal("").transform(() => undefined));

const isoTime = z.iso.datetime({ offset: true }).optional().or(z.literal("").transform(() => undefined));
const httpsUrl = (label: string) => z.string().trim().max(500).refine((s) => safeHttps(s) !== null, `${label}: use a full https:// address.`);
const id = z.string().regex(/^[a-z0-9-]{6,40}$/, "Invalid id.");

const siteForChecks = new URL("https://emmanuelstudio.dev");

export const hubLinkSchema = z
  .object({
    id,
    type: z.enum(linkTypes),
    title: plain(80, "Title").min(1, "Give the link a title."),
    description: optionalPlain(160, "Description"),
    url: z.string().trim().max(500).optional().or(z.literal("").transform(() => undefined)),
    platform: z.enum(platforms).optional(),
    icon: z.enum(linkIcons).optional(),
    phone: z.string().trim().max(24).optional().or(z.literal("").transform(() => undefined)),
    message: optionalPlain(500, "Message"),
    email: z.string().trim().max(200).optional().or(z.literal("").transform(() => undefined)),
    subject: optionalPlain(120, "Subject"),
    slug: z.string().trim().max(80).optional().or(z.literal("").transform(() => undefined)),
    thumbnail: optionalMedia,
    sectionId: id.optional().or(z.literal("").transform(() => undefined)),
    visible: z.boolean(),
    featured: z.boolean(),
    badge: optionalPlain(24, "Badge"),
    buttonLabel: optionalPlain(30, "Button text"),
    startsAt: isoTime,
    endsAt: isoTime,
    style: z.enum(linkStyles),
  })
  .superRefine((l, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message: `${l.title || "A link"}: ${message}` });
    switch (l.type) {
      case "website":
      case "custom":
        if (!safeHttps(l.url)) issue("url", "use a full https:// address (no http, javascript or local addresses).");
        break;
      case "social":
        if (!l.platform) issue("platform", "choose the platform.");
        else if (!safeHttps(l.url)) issue("url", "use the profile’s full https:// address.");
        else if (!destinationOf(l, siteForChecks)) issue("url", `that address isn’t on ${platformInfo[l.platform].label} (${platformInfo[l.platform].hosts.join(", ")}).`);
        break;
      case "whatsapp":
        if (!phoneDigits(l.phone)) issue("phone", "use the full international number, like +234 801 234 5678.");
        break;
      case "phone":
        if (!phoneDigits(l.phone)) issue("phone", "use the full international number, like +44 20 7946 0000.");
        break;
      case "email":
        if (!l.email || !emailPattern.test(l.email)) issue("email", "use a valid email address.");
        break;
      case "product":
      case "project":
        if (!l.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(l.slug)) issue("slug", `choose the ${l.type}.`);
        break;
    }
    if (l.startsAt && l.endsAt && Date.parse(l.endsAt) <= Date.parse(l.startsAt)) issue("endsAt", "the end must come after the start.");
  });

export const linkHubSchema = z
  .object({
    profile: z.object({
      name: plain(60, "Name").min(1, "Add a display name."),
      title: optionalPlain(80, "Professional title"),
      bio: optionalPlain(280, "Biography"),
      location: optionalPlain(60, "Location"),
      website: httpsUrl("Website").optional().or(z.literal("").transform(() => undefined)),
      avatar: optionalMedia,
      email: z.string().trim().max(200).refine((s) => emailPattern.test(s), "Contact email: use a valid address.").optional().or(z.literal("").transform(() => undefined)),
      phone: z.string().trim().max(24).refine((s) => phoneDigits(s) !== null, "Contact phone: use the full international number.").optional().or(z.literal("").transform(() => undefined)),
      showContact: z.boolean(),
    }),
    socials: z
      .array(
        z.object({ platform: z.enum(platforms), url: httpsUrl("Social profile") }).superRefine((s, ctx) => {
          if (!destinationOf({ type: "social", platform: s.platform, url: s.url }, siteForChecks))
            ctx.addIssue({ code: "custom", path: ["url"], message: `That address isn’t on ${platformInfo[s.platform].label}.` });
        }),
      )
      .max(12, "Up to 12 social shortcuts."),
    sections: z.array(z.object({ id, title: plain(40, "Section title").min(1, "Give the section a title.") })).max(8, "Up to 8 sections."),
    links: z.array(hubLinkSchema).max(60, "Up to 60 links."),
    maxLinks: z.number().int().min(1, "Show at least one link.").max(60, "Up to 60 links.").optional(),
    selectedWork: z.object({ visible: z.boolean(), description: optionalPlain(90, "Selected work description") }).optional(),
    appearance: z.object({
      art: z.object({ desktop: optionalMedia, tablet: optionalMedia, mobile: optionalMedia }),
      focus: z.enum(artFocus),
      accent: z.enum(accents),
      overlay: z.enum(overlays),
      linkStyle: z.enum(linkStyles),
      panel: z.enum(panels).optional(),
      announcement: z
        .object({ text: plain(140, "Announcement"), url: httpsUrl("Announcement link").optional().or(z.literal("").transform(() => undefined)), visible: z.boolean() })
        .optional(),
      footer: optionalPlain(120, "Footer text"),
    }),
    seo: z.object({ title: optionalPlain(70, "Search title"), description: optionalPlain(200, "Search description") }).optional(),
  })
  .superRefine((hub, ctx) => {
    const ids = new Set<string>();
    hub.links.forEach((l, i) => {
      if (ids.has(l.id)) ctx.addIssue({ code: "custom", path: ["links", i, "id"], message: "Two links share an id." });
      ids.add(l.id);
      if (l.sectionId && !hub.sections.some((s) => s.id === l.sectionId)) ctx.addIssue({ code: "custom", path: ["links", i, "sectionId"], message: `${l.title}: its section no longer exists.` });
    });
    const max = hub.maxLinks ?? 8;
    if (hub.links.length > max) ctx.addIssue({ code: "custom", path: ["links"], message: `There are ${hub.links.length} links but the limit is ${max}. Raise the limit or remove links.` });
    if (hub.links.filter((l) => l.featured).length > 1) ctx.addIssue({ code: "custom", path: ["links"], message: "Only one link can be featured." });
  });
