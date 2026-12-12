import "@/styles/products.css";
import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Section } from "@/components/layout/section";
import { InPreparation } from "@/components/shared/in-preparation";
import { getBrand } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";
import { CatalogueFilter } from "@/features/products/components/catalogue-filter";
import { FeaturedBundle } from "@/features/products/components/featured-bundle";
import { OfferingRow } from "@/features/products/components/offering-row";
import { getAudience, getCategories, getOfferings } from "@/features/products/queries";

const page = {
  title: "Products and packages",
  description: "Websites, web applications, stores, commercial motion graphics and packages that combine them. Every price is quoted in writing.",
  path: "/products",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildManagedMetadata(await getBrand(), page);
}

export default async function ProductsPage() {
  const [brand, offerings, categories, audience] = await Promise.all([getBrand(), getOfferings(), getCategories(), getAudience()]);
  const { locale } = brand.regional;
  const featured = offerings.find((o) => o.kind === "bundle" && o.featured);

  return (
    <>
      <PageHero
        art="products"
        index="03"
        eyebrow="Products"
        title={
          <>
            What I make, <span className="type-editorial">ready to order</span>
          </>
        }
        lead="Websites, applications, stores and commercial films, on their own or planned together as one package. Each one is scoped and quoted in writing before work starts."
      />

      {featured ? <FeaturedBundle bundle={featured} audience={audience} locale={locale} /> : null}

      <Section aria-labelledby="catalogue-title">
        <Container className="flex flex-col gap-[clamp(2rem,1.5rem+2vw,3.5rem)]">
          <h2 id="catalogue-title" className="home-title">
            The <span className="type-editorial">catalogue</span>
          </h2>
          {offerings.length ? (
            <CatalogueFilter
              categories={categories.map(({ slug, name }) => ({ slug, name }))}
              items={offerings.map((o) => ({
                id: o.id,
                category: o.category?.slug ?? null,
                words: [o.name, o.tagline, o.summary, o.category?.name, o.kind === "bundle" ? "bundle package" : "", ...o.components.map((c) => c.name)]
                  .filter(Boolean)
                  .join(" ")
                  .toLowerCase(),
                node: <OfferingRow offering={o} locale={locale} />,
              }))}
            />
          ) : (
            <InPreparation>The catalogue is being prepared and will be published here.</InPreparation>
          )}
        </Container>
      </Section>
    </>
  );
}
