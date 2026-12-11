/* eslint-disable @next/next/no-img-element -- small, ready-sized decoration: no JavaScript needed */
import city from "./wall/city.webp";
import glass from "./wall/glass.webp";
import globe from "./wall/globe.webp";
import laptop from "./wall/laptop.webp";
import phone from "./wall/phone.webp";
import photo from "./wall/photo.webp";
import robot from "./wall/robot.webp";
import rocket from "./wall/rocket.webp";
import screen from "./wall/screen.webp";
import send from "./wall/send.webp";

/** Neighbours always differ; each column slides its own way on scroll. */
const columns = [
  [city, globe, phone, rocket],
  [send, photo, robot, globe],
  [screen, laptop, glass, send],
  [rocket, city, globe, photo],
];

/**
 * The picture wall behind the sculpture: 3D pictures of what the studio does,
 * made in Blender (scripts/art/wall). Purely decorative.
 */
export function HeroWall() {
  return (
    <div aria-hidden className="hero-wall" data-hero-wall="">
      <div className="hero-wall-grid">
        {columns.map((pictures, c) => (
          <div key={c} className="hero-wall-col">
            {pictures.map((picture, i) => (
              <img
                key={i}
                src={picture.src}
                alt=""
                width={picture.width}
                height={picture.height}
                loading="lazy"
                decoding="async"
                fetchPriority="low"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
