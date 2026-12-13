import { ArrowUpRight, ExternalLink, MapPin } from "lucide-react";
import type { ResolvedHub, ResolvedLink } from "../queries";
import { HubIcon } from "./hub-icon";

/*
 * The Link Hub page: a compact identity card in two zones.
 *  - Top: the rendered sculpture, with the profile over the dark gallery floor.
 *  - An iridescent ribbon wave separates the zones.
 *  - Bottom: a warm champagne panel holding the buttons, two per row on phones.
 * The top zone takes whatever height the buttons leave, so up to eight of the
 * owner's links plus Selected work fit one phone screen; past that the page
 * simply scrolls. Every button is a plain link to the real destination; the
 * only script (HubClient) counts taps and helps in-app browsers.
 */

/** The ribbon: a thin, iridescent band with a soft highlight, over the panel colour. */
function Ribbon() {
  // Top and bottom edges of the band; the bottom edge also starts the panel below.
  const top = "M0 18 C60 8 140 6 200 16 S340 30 400 14";
  const bottom = "C340 39 260 27 200 26 C140 16 60 18 0 27";
  const floor = "M0 27 C60 18 140 16 200 26 C260 27 340 39 400 23 V40 H0 Z";
  return (
    <svg
      className="lh-ribbon"
      viewBox="0 0 400 40"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="lh-iris" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#f3c983" />
          <stop offset="0.2" stopColor="#f19bb5" />
          <stop offset="0.4" stopColor="#b598ff" />
          <stop offset="0.6" stopColor="#7cc0ff" />
          <stop offset="0.8" stopColor="#6fe0bd" />
          <stop offset="1" stopColor="#f1d98a" />
        </linearGradient>
        <linearGradient id="lh-iris-shade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#3a2a10" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <path className="lh-ribbon-floor" d={floor} />
      <path d={`${top} L400 23 ${bottom} Z`} fill="url(#lh-iris)" />
      <path d={`${top} L400 23 ${bottom} Z`} fill="url(#lh-iris-shade)" />
      <path
        d={top}
        fill="none"
        stroke="#fff"
        strokeOpacity="0.75"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function LinkButton({ link, wide }: { link: ResolvedLink; wide: boolean }) {
  return (
    <li className={`lh-item${wide ? " lh-wide" : ""}`} data-style={link.style}>
      <a
        href={link.href}
        className="lh-btn"
        data-link={link.id}
        data-kind={link.kind}
        rel={link.type === "social" ? "me noopener" : "noopener"}
      >
        {link.thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- media-library picture of any size
          <img
            src={link.thumbUrl}
            alt=""
            className="lh-thumb"
            loading="lazy"
            decoding="async"
            width={28}
            height={28}
          />
        ) : (
          <span className="lh-icon">
            <HubIcon
              type={link.type}
              platform={link.platform}
              icon={link.icon}
              href={link.href}
              className="size-[1.1rem]"
            />
          </span>
        )}
        <span className="lh-text">
          <span className="lh-title">{link.title}</span>
          {wide && link.description ? (
            <span className="lh-desc">{link.description}</span>
          ) : null}
        </span>
        {link.badge ? <span className="lh-badge">{link.badge}</span> : null}
        {wide ? <ArrowUpRight className="lh-arrow size-4" aria-hidden /> : null}
      </a>
    </li>
  );
}

/**
 * Two per row on phones (four on wider screens): the automatic Selected work,
 * the featured link, a link with a description and a lone last link span the row.
 */
function arrange(hub: ResolvedHub) {
  const out: { link: ResolvedLink; wide: boolean }[] = [];
  if (hub.selectedWork) out.push({ link: hub.selectedWork, wide: true });
  if (hub.featured) out.push({ link: hub.featured, wide: true });
  return out;
}

/** The owner's links: one per cell; a single link takes the whole row (CSS also stretches a lone last one on phones). */
function grid(links: ResolvedLink[]) {
  return links.map((l) => ({ link: l, wide: links.length === 1 }));
}

export function HubView({
  hub,
  pageUrl,
  preview = false,
}: {
  hub: ResolvedHub;
  pageUrl: string;
  preview?: boolean;
}) {
  const { profile, appearance: a } = hub;
  // Inside the admin preview the admin layout already provides <main>.
  const Main = preview ? "div" : "main";
  const top = arrange(hub);
  const phoneArt = a.art.mobile ? a.artSet.mobile : a.artSet.tablet;
  const owned =
    hub.groups.reduce((n, g) => n + g.links.length, 0) + (hub.featured ? 1 : 0);
  return (
    <div
      className="lh-root"
      data-accent={a.accent}
      data-panel={a.panel ?? "champagne"}
      data-links={a.linkStyle}
      data-scroll={hub.maxLinks > 8 || owned > 8 ? "" : undefined}
      data-preview={preview || undefined}
    >
      <div className="lh-frame">
        <div className="lh-stage">
          {/* The tablet render keeps the sculpture centred, so it suits the phone strip
            and the desktop card alike; an admin's own phone picture still wins on phones. */}
          <picture className="lh-art">
            <source
              media="(max-width: 699px)"
              type={phoneArt.avif ? "image/avif" : undefined}
              srcSet={phoneArt.avif ?? phoneArt.webp}
              sizes="100vw"
            />
            {phoneArt.srcSet ? (
              <source
                media="(max-width: 699px)"
                type="image/webp"
                srcSet={phoneArt.srcSet}
                sizes="100vw"
              />
            ) : null}
            {a.artSet.tablet.avif ? (
              <source
                type="image/avif"
                srcSet={a.artSet.tablet.avif}
                sizes="34rem"
              />
            ) : null}
            <img
              src={a.artSet.tablet.webp}
              srcSet={a.artSet.tablet.srcSet}
              sizes="34rem"
              alt=""
              fetchPriority="high"
              decoding="async"
              className="lh-art-img"
            />
          </picture>

          {a.announcement?.visible && a.announcement.text ? (
            a.announcement.url ? (
              <a
                href={a.announcement.url}
                className="lh-announce"
                data-link="announcement"
                data-kind="web"
              >
                <span className="lh-announce-dot" aria-hidden />
                {a.announcement.text}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
            ) : (
              <p className="lh-announce">
                <span className="lh-announce-dot" aria-hidden />
                {a.announcement.text}
              </p>
            )
          ) : null}
          <button
            type="button"
            className="lh-handoff"
            data-handoff={pageUrl}
            data-link="page"
            hidden
          >
            <ExternalLink className="size-3.5" aria-hidden />
            <span data-handoff-label>Open in browser</span>
          </button>

          <header className="lh-profile">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- profile picture from the brand or the media library
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="lh-avatar"
                width={64}
                height={64}
              />
            ) : (
              <span className="lh-avatar lh-avatar-initials" aria-hidden>
                {profile.initials}
              </span>
            )}
            <div className="lh-ident">
              <h1 className="lh-name">{profile.name}</h1>
              {profile.title ? (
                <p className="lh-role">{profile.title}</p>
              ) : null}
              {profile.bio ? <p className="lh-bio">{profile.bio}</p> : null}
              {profile.location ? (
                <p className="lh-location">
                  <MapPin className="size-3" aria-hidden /> {profile.location}
                </p>
              ) : null}
            </div>
          </header>
          <Ribbon />
        </div>

        <Main id={preview ? undefined : "main-content"} className="lh-panel">
          <div className="lh-column">
            {hub.socials.length ? (
              <ul className="lh-socials" aria-label="Social profiles">
                {hub.socials.map((s) => (
                  <li key={s.platform + s.href}>
                    <a
                      href={s.href}
                      className="lh-social"
                      rel="me noopener"
                      aria-label={s.label}
                      title={s.label}
                      data-link={`social-${s.platform}`}
                      data-kind="web"
                    >
                      <HubIcon
                        type="social"
                        platform={s.platform}
                        className="size-4"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}

            {top.length ? (
              <ul className="lh-list" aria-label="Highlights">
                {top.map(({ link, wide }) => (
                  <LinkButton key={link.id} link={link} wide={wide} />
                ))}
              </ul>
            ) : null}

            {hub.groups.map((g) => (
              <section
                key={g.id ?? "main"}
                className="lh-group"
                aria-labelledby={g.title ? `lh-${g.id}` : undefined}
                aria-label={g.title ? undefined : "Links"}
              >
                {g.title ? (
                  <h2 id={`lh-${g.id}`} className="lh-group-title">
                    {g.title}
                  </h2>
                ) : null}
                <ul className="lh-list">
                  {grid(g.links).map(({ link, wide }) => (
                    <LinkButton key={link.id} link={link} wide={wide} />
                  ))}
                </ul>
              </section>
            ))}

            {hub.contact.email || hub.contact.phone ? (
              <address className="lh-contact">
                {hub.contact.email ? (
                  <a
                    href={`mailto:${hub.contact.email}`}
                    data-link="contact-email"
                    data-kind="mail"
                  >
                    {hub.contact.email}
                  </a>
                ) : null}
                {hub.contact.phone ? (
                  <a
                    href={`tel:${hub.contact.phone}`}
                    data-link="contact-phone"
                    data-kind="phone"
                  >
                    {hub.contact.phone}
                  </a>
                ) : null}
              </address>
            ) : null}

            {a.footer || profile.website ? (
              <footer className="lh-footer">
                {a.footer ? <p>{a.footer}</p> : null}
                {profile.website ? (
                  <a
                    href={profile.website}
                    data-link="footer-website"
                    data-kind="web"
                  >
                    {profile.websiteShown}
                  </a>
                ) : null}
              </footer>
            ) : null}
          </div>
        </Main>
      </div>

      <div
        className="lh-sheet"
        role="dialog"
        aria-modal="false"
        aria-labelledby="lh-sheet-title"
        hidden
      >
        <p id="lh-sheet-title" className="lh-sheet-title">
          Still inside the app?
        </p>
        <p className="lh-sheet-text" data-sheet-text>
          Tap the ••• menu at the top of this screen, then choose “Open in
          browser”.
        </p>
        <div className="lh-sheet-actions">
          <button type="button" className="lh-sheet-btn" data-copy>
            Copy link
          </button>
          <button
            type="button"
            className="lh-sheet-btn lh-sheet-close"
            data-close
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
