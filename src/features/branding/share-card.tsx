import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getBrand } from "@/features/branding/server";

/**
 * The generated social sharing card (opengraph-image and twitter-image), used
 * whenever no custom sharing image is published. The backdrop is the Work
 * page's night hero (public/media/og/share-card.jpg, a 1200×630 JPEG cut from
 * heroes/work-night-1920.webp, since the card renderer cannot read WebP). The
 * framed pieces sit on the right, so the name and tagline go on the dark left.
 * Rebuilt from the cached brand, so renaming the brand updates it.
 */
export const shareCardSize = { width: 1200, height: 630 };

export async function renderShareCard() {
  const [brand, backdrop] = await Promise.all([
    getBrand(),
    readFile(join(process.cwd(), "public/media/og/share-card.jpg")),
  ]);
  const src = `data:image/jpeg;base64,${backdrop.toString("base64")}`;
  const eyebrow = brand.professionalTitle ?? brand.studioName ?? "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#08080a" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={src} width={1200} height={630} style={{ position: "absolute", inset: 0, width: 1200, height: 630 }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background:
              "linear-gradient(90deg, rgba(8,8,10,0.7) 0%, rgba(8,8,10,0.45) 35%, rgba(8,8,10,0) 58%)",
          }}
        />
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            padding: 80,
            color: "#f2f0eb",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: "#9c99a3" }}>
            <div style={{ width: 12, height: 12, borderRadius: 12, background: "#d8c6a0" }} />
            {eyebrow}
          </div>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 620 }}>
            <div style={{ fontSize: 84, lineHeight: 1, letterSpacing: -2.5, fontWeight: 600, whiteSpace: "nowrap" }}>{brand.brandName}</div>
            {brand.tagline ? <div style={{ marginTop: 22, fontSize: 36, color: "#c4c1bb" }}>{brand.tagline}</div> : null}
          </div>
        </div>
      </div>
    ),
    shareCardSize,
  );
}
