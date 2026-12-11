import { getImageProps, type ImageProps } from "next/image";

/**
 * An optimised image (right size, AVIF/WebP, no layout shift) that ships no
 * JavaScript, unlike <Image>. Use it in Server Components.
 */
export function StaticImage(props: ImageProps) {
  const { props: img } = getImageProps(props);
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is required by ImageProps
  return <img {...img} />;
}
