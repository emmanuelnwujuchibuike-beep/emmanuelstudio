import { ArrowUpRight, ExternalLink, MapPin } from "lucide-react";
import type { ResolvedHub, ResolvedLink } from "../queries";
import { HubIcon } from "./hub-icon";

/*
 * The Link Hub page itself: server-rendered, every destination a plain link
 * to the real address (crawlers and screen readers see exactly where each one
 * goes). The only script is the small HubClient island, which counts taps and,
 * inside in-app browsers only, offers to reopen web links in the system browser.
 */

function LinkCard({ link, featured = false }: { link: ResolvedLink; featured?: boolean }) {
  const label = link.kind === "mail" ? "Email" : link.kind === "phone" ? "Call" : null;
  return (
    <li className={`lh-item${featured ? " lh-item-featured" : ""}`} data-style={link.style}>
      <a href={link.href} className="lh-card" data-link={link.id} data-kind={link.kind} rel={link.type === "social" ? "me noopener" : "noopener"}>
        {featured && link.thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- media-library picture of any size
          <img src={link.thumbUrl} alt="" className="lh-thumb-wide" loading="lazy" decoding="async" />
        ) : null}
        <span className="lh-card-row">
          {!featured && link.thumbUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- media-library picture of any size
            <img src={link.thumbUrl} alt="" className="lh-thumb" loading="lazy" decoding="async" width={44} height={44} />
          ) : (
            <span className="lh-icon">
              <HubIcon type={link.type} platform={link.platform} icon={link.icon} />
            </span>
          )}
          <span className="lh-text">
            <span className="lh-title">
              {link.title}
              {link.badge ? <span className="lh-badge">{link.badge}</span> : null}
            </span>
            {link.description ? <span className="lh-desc">{link.description}</span> : null}
            <span className="lh-dest">
              {label ? `${label} · ` : null}
              {link.shown}
            </span>
          </span>
          {featured && link.buttonLabel ? (
            <span className="lh-cta">
              {link.buttonLabel}
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          ) : (
            <ArrowUpRight className="lh-arrow size-4" aria-hidden />
          )}
        </span>
      </a>
      {link.kind === "web" ? (
        <button type="button" className="lh-handoff" data-handoff={link.href} data-link={link.id} hidden>
          <ExternalLink className="size-3.5" aria-hidden />
          <span data-handoff-label>Open in browser</span>
          <span className="sr-only"> — {link.title}</span>
        </button>
      ) : null}
    </li>
  );
}

export function HubView({ hub, preview = false }: { hub: ResolvedHub; preview?: boolean }) {
  const { profile, appearance: a } = hub;
  // Inside the admin preview the admin layout already provides <main>.
  const Main = preview ? "div" : "main";
  return (
    <div className="lh-root" data-accent={a.accent} data-overlay={a.overlay} data-focus={a.focus} data-links={a.linkStyle} data-preview={preview || undefined}>
      <picture className="lh-art">
        <source media="(max-width: 699px)" type={a.artSet.mobile.avif ? "image/avif" : undefined} srcSet={a.artSet.mobile.avif ?? a.artSet.mobile.webp} sizes="100vw" />
        {a.artSet.mobile.srcSet ? <source media="(max-width: 699px)" type="image/webp" srcSet={a.artSet.mobile.srcSet} sizes="100vw" /> : null}
        <source media="(max-width: 1099px) and (orientation: portrait)" type={a.artSet.tablet.avif ? "image/avif" : undefined} srcSet={a.artSet.tablet.avif ?? a.artSet.tablet.webp} sizes="100vw" />
        {a.artSet.tablet.srcSet ? <source media="(max-width: 1099px) and (orientation: portrait)" type="image/webp" srcSet={a.artSet.tablet.srcSet} sizes="100vw" /> : null}
        {a.artSet.desktop.avif ? <source type="image/avif" srcSet={a.artSet.desktop.avif} sizes="100vw" /> : null}
        <img src={a.artSet.desktop.webp} srcSet={a.artSet.desktop.srcSet} sizes="100vw" alt="" fetchPriority="high" decoding="async" className="lh-art-img" />
      </picture>
      <div className="lh-veil" aria-hidden />

      <Main id={preview ? undefined : "main-content"} className="lh-main">
        {a.announcement?.visible && a.announcement.text ? (
          a.announcement.url ? (
            <a href={a.announcement.url} className="lh-announce" data-link="announcement" data-kind="web">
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

        <header className="lh-profile">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- profile picture from the brand or the media library
            <img src={profile.avatarUrl} alt={profile.name} className="lh-avatar" width={96} height={96} />
          ) : (
            <span className="lh-avatar lh-avatar-initials" aria-hidden>
              {profile.initials}
            </span>
          )}
          <h1 className="lh-name">{profile.name}</h1>
          {profile.title ? <p className="lh-role">{profile.title}</p> : null}
          {profile.location ? (
            <p className="lh-location">
              <MapPin className="size-3.5" aria-hidden /> {profile.location}
            </p>
          ) : null}
          {profile.bio ? <p className="lh-bio">{profile.bio}</p> : null}
          {hub.socials.length ? (
            <ul className="lh-socials" aria-label="Social profiles">
              {hub.socials.map((s) => (
                <li key={s.platform + s.href}>
                  <a href={s.href} className="lh-social" rel="me noopener" aria-label={s.label} title={s.label} data-link={`social-${s.platform}`} data-kind="web">
                    <HubIcon type="social" platform={s.platform} className="size-[1.15rem]" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        {hub.featured ? (
          <ul className="lh-list" aria-label="Featured">
            <LinkCard link={hub.featured} featured />
          </ul>
        ) : null}

        {hub.groups.map((g) => (
          <section key={g.id ?? "main"} className="lh-group" aria-labelledby={g.title ? `lh-${g.id}` : undefined} aria-label={g.title ? undefined : "Links"}>
            {g.title ? (
              <h2 id={`lh-${g.id}`} className="lh-group-title">
                {g.title}
              </h2>
            ) : null}
            <ul className="lh-list">
              {g.links.map((l) => (
                <LinkCard key={l.id} link={l} />
              ))}
            </ul>
          </section>
        ))}

        {hub.contact.email || hub.contact.phone ? (
          <address className="lh-contact">
            {hub.contact.email ? (
              <a href={`mailto:${hub.contact.email}`} data-link="contact-email" data-kind="mail">
                {hub.contact.email}
              </a>
            ) : null}
            {hub.contact.phone ? (
              <a href={`tel:${hub.contact.phone}`} data-link="contact-phone" data-kind="phone">
                {hub.contact.phone}
              </a>
            ) : null}
          </address>
        ) : null}

        <footer className="lh-footer">
          {a.footer ? <p>{a.footer}</p> : null}
          {profile.website ? (
            <a href={profile.website} data-link="footer-website" data-kind="web">
              {profile.websiteShown}
            </a>
          ) : null}
        </footer>
      </Main>

      <div className="lh-sheet" role="dialog" aria-modal="false" aria-labelledby="lh-sheet-title" hidden>
        <p id="lh-sheet-title" className="lh-sheet-title">
          Still inside the app?
        </p>
        <p className="lh-sheet-text" data-sheet-text>
          Tap the ••• menu at the top of this screen, then choose “Open in browser”.
        </p>
        <div className="lh-sheet-actions">
          <button type="button" className="lh-sheet-btn" data-copy>
            Copy link
          </button>
          <button type="button" className="lh-sheet-btn lh-sheet-close" data-close>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
