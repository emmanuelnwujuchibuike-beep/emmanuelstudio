import { ImageResponse } from "next/og";
import { getBrand } from "@/features/branding/server";

/**
 * Generated social sharing card, used whenever no custom sharing image is
 * published (an uploaded og_image_url in the root metadata overrides this).
 * Rebuilt from the cached brand, so renaming the brand updates it.
 */
export const alt = "Brand card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const brand = await getBrand();
  const eyebrow = brand.professionalTitle ?? brand.studioName ?? "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background:
            "radial-gradient(ellipse 80% 70% at 20% 0%, rgba(149,132,255,0.30), rgba(8,8,10,0) 60%), #08080a",
          color: "#f2f0eb",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: "#76747d" }}>
          <div style={{ width: 12, height: 12, borderRadius: 12, background: "#d8c6a0" }} />
          {eyebrow}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 112, lineHeight: 1, letterSpacing: -4, fontWeight: 600 }}>{brand.brandName}</div>
          <div style={{ marginTop: 20, fontSize: 40, color: "#b3b0ab" }}>{brand.tagline}</div>
        </div>
      </div>
    ),
    size,
  );
}
