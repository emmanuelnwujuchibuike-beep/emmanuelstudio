import type { Project } from "./types";
import ai from "./media/frenzsave-ai.webp";
import campaign from "./media/clothing-campaign.webp";
import clothingStore from "./media/clothing-store.webp";
import cover from "./media/frenzsave-cover.webp";
import download from "./media/frenzsave-download.webp";
import frenzsaveSite from "./media/frenzsave-site.webp";
import frenzsaveSiteMobile from "./media/frenzsave-site-mobile.webp";
import frenzsaveSaas from "./media/frenzsave-saas-cover.webp";
import earn from "./media/frenzsave-earn.webp";
import hushlessCover from "./media/hushless-cover.webp";
import hushlessDark from "./media/hushless-dark.webp";
import hushlessHood from "./media/hushless-hood.webp";
import hushlessLook from "./media/hushless-look.webp";
import hushlessName from "./media/hushless-name.webp";
import hushlessRail from "./media/hushless-rail.webp";
import hushlessTee from "./media/hushless-tee.webp";
import outfitPlanner from "./media/outfit-planner.webp";
import poster from "./media/frenzsave-poster.webp";
import vertical from "./media/frenzsave-vertical.webp";
import rodoBooth from "./media/rodo-booth.webp";
import rodoCover from "./media/rodo-cover.webp";
import rodoFlat from "./media/rodo-flat.webp";
import rodoLogo from "./media/rodo-logo.webp";
import rodoMacro from "./media/rodo-macro.webp";
import rodoRoom from "./media/rodo-room.webp";
import rodoSite from "./media/rodo-site.webp";
import rodoTable from "./media/rodo-table.webp";

/*
 * Projects kept in code, until a later stage manages every project in the
 * admin. Videos uploaded in the admin are added to these by queries.ts.
 *
 * Only facts that can be checked. No clients, results or figures.
 */
const base: Pick<Project, "status" | "visibility" | "motionCategories" | "videos" | "year"> = {
  status: "published",
  visibility: "public",
  motionCategories: [],
  videos: [],
  year: null,
};

const MEDIA = "/media/frenzsave-promo";

export const codeProjects: Project[] = [
  {
    ...base,
    id: "frenzsave-promo",
    slug: "frenzsave-promo",
    title: "Frenzsave promo film",
    description: "Forty-two seconds that introduce a SaaS product without a word of narration.",
    category: "motion-graphics",
    motionCategories: ["saas-promos"],
    kind: "Promotional video",
    classification: "own-product",
    year: 2026,
    tools: ["HTML and CSS animation", "JavaScript", "Blender", "FFmpeg"],
    featuredOrder: 1,
    homepageOrder: null,
    cover: {
      type: "image",
      image: { src: cover, alt: "A phone turning in warm light between the words Save, Discover, Create and earn" },
    },
    videos: [
      {
        id: "widescreen",
        label: "Widescreen",
        sources: [
          { src: `${MEDIA}/film-1080.mp4`, type: "video/mp4" },
        ],
        poster: { src: poster, alt: "Title card: Meet Frenzsave" },
        preview: `${MEDIA}/preview.mp4`,
        width: 1920,
        height: 1080,
        seconds: 42,
        fps: 60,
        description:
          "Animated type and interface, with music and sound effects and no speech. A link is pasted and a video saved, then the film moves through discovering, creating with AI and earning. A phone turns in warm light before the Frenzsave logo.",
      },
      {
        id: "vertical",
        label: "Vertical",
        sources: [{ src: `${MEDIA}/vertical-720.mp4`, type: "video/mp4" }],
        poster: { src: vertical, alt: "The vertical cut: a phone under the words Save, Discover, Create and earn" },
        preview: null,
        width: 720,
        height: 1280,
        seconds: 42,
        fps: 30,
        description: "The same film, recomposed for a phone screen.",
      },
    ],
    story: {
      overview: "A commercial for Frenzsave, carried by type, interface animation and sound.",
      purpose: "Introduce the whole app in under a minute: saving, discovering, creating and earning.",
      contribution: "The whole film, from motion design and 3D to the sound mix and the edit.",
      direction:
        "Words land with a spring and drop away one by one. Colour is graded to this studio’s warm champagne, and scenes change on the beat.",
      process: [
        { title: "Motion", text: "Every frame is drawn by code, so timing can be tuned to a single frame." },
        { title: "3D", text: "The phone shot is modelled, lit and rendered in Blender." },
        { title: "Sound", text: "Real recorded effects sit over the music. There is no voiceover." },
      ],
      result: "A finished film in two cuts: widescreen at 60 frames a second, and vertical for phones.",
      gallery: [
        { src: download, alt: "The download card, saving a video" },
        { src: ai, alt: "The Create with AI scene" },
        { src: earn, alt: "Three cards: sticker gifts, exclusive posts and creator analytics" },
      ],
    },
    film: {
      concept: "One app, four verbs. Each scene shows one of them happening on screen, so the film explains Frenzsave without a narrator.",
      script: ["Meet Frenzsave", "Save. Discover. Create and earn."],
      techniques: "Interface scenes are drawn and animated in code, frame by frame. The closing phone is modelled, lit and rendered in Blender.",
      typography: "Words spring in, hold for a beat and drop away one at a time, in warm champagne on black.",
      sound: "Music with real recorded effects on every move. No voiceover.",
    },
    preview: { url: "https://www.frenzsave.com/", label: "frenzsave.com", embed: true },
    screens: [
      { image: { src: frenzsaveSite, alt: "The Frenzsave home page: Save. Discover. Create and earn, above a box for pasting a video link", width: 1440, height: 900 }, device: "desktop", caption: "frenzsave.com on a laptop" },
      { image: { src: frenzsaveSiteMobile, alt: "The Frenzsave home page on a phone, with the download box and the app’s bottom menu", width: 390, height: 844 }, device: "mobile", caption: "And on a phone" },
    ],
    relatedSlugs: ["frenzsave", "hushless", "rodo"],
  },
  {
    ...base,
    id: "frenzsave",
    slug: "frenzsave",
    title: "Frenzsave",
    description: "Save, discover, create with AI and earn, in one SaaS product.",
    category: "saas",
    kind: "SaaS product",
    classification: "own-product",
    year: 2026,
    tools: [],
    featuredOrder: 1.5,
    homepageOrder: null,
    cover: {
      type: "image",
      image: { src: frenzsaveSaas, alt: "The Frenzsave home page: Save. Discover. Create and earn, above a box for pasting a video link" },
    },
    story: {
      overview: "Frenzsave is my own SaaS product: save videos from the platforms people already use, discover what others share, and create with AI.",
      purpose: null,
      contribution: "The product itself: design and build.",
      direction: null,
      process: [],
      result: null,
      gallery: [],
    },
    preview: { url: "https://www.frenzsave.com/", label: "frenzsave.com", embed: true },
    screens: [
      { image: { src: frenzsaveSite, alt: "The Frenzsave home page: Save. Discover. Create and earn, above a box for pasting a video link", width: 1440, height: 900 }, device: "desktop", caption: "frenzsave.com on a laptop" },
      { image: { src: frenzsaveSiteMobile, alt: "The Frenzsave home page on a phone, with the download box and the app’s bottom menu", width: 390, height: 844 }, device: "mobile", caption: "And on a phone" },
    ],
    relatedSlugs: ["frenzsave-promo"],
  },
  {
    ...base,
    id: "demo-rodo",
    slug: "rodo",
    title: "Rodo restaurant",
    description: "A restaurant’s logo, dining room, packaging and advertisement, with a chili for a mascot.",
    category: "motion-graphics",
    motionCategories: ["brand-ads"],
    kind: "Brand advertisement",
    classification: "demonstration",
    year: 2026,
    tools: ["Blender", "SVG animation", "ElevenLabs", "FFmpeg"],
    featuredOrder: 2,
    homepageOrder: null,
    cover: {
      type: "image",
      image: { src: rodoCover, alt: "A bowl of rice with plantain and grilled skewers, beside the words Dinner with a kick" },
    },
    videos: [
      {
        id: "widescreen",
        label: "Widescreen",
        sources: [
          { src: "/media/rodo/film.av1.mp4", type: 'video/mp4; codecs="av01.0.08M.10"' },
          { src: "/media/rodo/film.hevc.mp4", type: 'video/mp4; codecs="hvc1.2.4.L120.B0"' },
          { src: "/media/rodo/film-1080.mp4", type: "video/mp4" },
        ],
        poster: { src: rodoCover, alt: "A bowl of rice with plantain and grilled skewers, beside the words Dinner with a kick" },
        preview: "/media/rodo/preview.mp4",
        previewSources: [
          { src: "/media/rodo/preview.av1.mp4", type: 'video/mp4; codecs="av01.0.08M.10"' },
          { src: "/media/rodo/preview.hevc.mp4", type: 'video/mp4; codecs="hvc1.2.4.L120.B0"' },
        ],
        width: 1920,
        height: 1080,
        seconds: 45,
        fps: 30,
        description:
          "A narrator speaks, and each word bounces onto the screen as it is said. A single leaf on a plate gives way to a huge bowl of rice. A pepper takes charge, the dining room fills the screen, and a takeaway bag runs off on drawn legs.",
      },
    ],
    story: {
      overview: "A complete look for a restaurant I made up. It is a demonstration, not work for a client.",
      purpose: "Show how one idea, a chili with a personality, can run through a whole restaurant.",
      contribution: "The name, the logo, the script, the drawings, the 3D food and rooms, the animation and the sound mix.",
      direction:
        "Deep green, chili red and warm wood keep it grown-up. The cartoons stay simple line drawings, on the wall, the cup and the bag, so the food does the talking.",
      process: [
        { title: "Brand", text: "A heavy wordmark over a chili bent into a smile, and a small cast of drawn vegetables." },
        { title: "3D", text: "The food, the table and the dining room are modelled and lit in Blender." },
        { title: "Film", text: "Type bounces in time with the narrator. The voice and sound effects are generated with ElevenLabs." },
      ],
      result: null,
      gallery: [
        { src: rodoFlat, alt: "Three bowls of rice on a wooden table, seen from above" },
        { src: rodoBooth, alt: "A bowl waiting at a marble table beside the leather bench" },
        { src: rodoMacro, alt: "Slices of golden plantain, close up" },
        { src: rodoRoom, alt: "The dining room: a leather bench, marble tables and a green wall painted with the cartoon cast" },
        { src: rodoTable, alt: "The rice bowl on a wooden table beside a Rodo cup and paper bag" },
        { src: rodoSite, alt: "The restaurant’s home page: Dinner with a kick" },
        { src: rodoLogo, alt: "The Rodo logo on chili red, with the drawn vegetables around it" },
      ],
    },
    film: {
      concept: "Most dinners are polite. This one kicks the door in. A chili with a personality carries the idea from the logo to the takeaway bag.",
      script: ["Some dinners are polite.", "They sit up straight, and say very little.", "This one, kicks…", "Dinner with a kick.", "So come in. Sit down. Stay a while."],
      techniques: "The food, the table and the dining room are modelled and lit in Blender, then filmed with moving cameras. The cartoon cast stays simple line drawings, on the wall, the cup and the bag.",
      typography: "Each word bounces onto the screen as the narrator says it. The big words kick in and shake.",
      sound: "A narrator, music and effects generated with ElevenLabs, mixed to −14.4 LUFS for social platforms.",
    },
  },
  {
    ...base,
    id: "demo-hushless",
    slug: "hushless",
    title: "Hushless clothing",
    description: "A clothing label’s commercial, where a quiet grey wardrobe gets turned up.",
    category: "motion-graphics",
    motionCategories: ["brand-ads"],
    kind: "Brand advertisement",
    classification: "demonstration",
    year: 2026,
    tools: ["Three.js", "WebGL", "ElevenLabs", "FFmpeg"],
    featuredOrder: 3,
    homepageOrder: null,
    cover: { type: "image", image: { src: hushlessCover, alt: "The Hushless name in large letters on red, under the T-shirt, hoodie and trousers, above the words Wear it loud" } },
    videos: [
      {
        id: "widescreen",
        label: "Widescreen",
        sources: [
          { src: "/media/hushless/film.av1.mp4", type: 'video/mp4; codecs="av01.0.08M.10"' },
          { src: "/media/hushless/film.hevc.mp4", type: 'video/mp4; codecs="hvc1.2.4.L120.B0"' },
          { src: "/media/hushless/film-1080.mp4", type: "video/mp4" },
        ],
        poster: { src: hushlessCover, alt: "The Hushless name in large letters on red, under the T-shirt, hoodie and trousers, above the words Wear it loud" },
        preview: "/media/hushless/preview.mp4",
        previewSources: [
          { src: "/media/hushless/preview.av1.mp4", type: 'video/mp4; codecs="av01.0.08M.10"' },
          { src: "/media/hushless/preview.hevc.mp4", type: 'video/mp4; codecs="hvc1.2.4.L120.B0"' },
        ],
        width: 1920,
        height: 1080,
        seconds: 45,
        fps: 30,
        description:
          "Plain grey T-shirts hang in silence under one swinging lamp, stirring in a draught. A volume knob turns, the beat drops, and three garments arrive in time. The word Flames burns onto a wall, the lights go out until only the trousers’ piping glows, and the name lands in red with the whole collection.",
      },
    ],
    story: {
      overview: "A commercial for a clothing label I made up. It is a demonstration, not work for a client.",
      purpose: "Show how a small collection can carry a full commercial.",
      contribution: "The name, the script, the sets, lighting and camera, the 3D type and the sound mix. The clothes come from supplied pictures.",
      direction: "Grey and silent until the beat drops, then black, bone and red. The clothes are lit like a photo shoot, and the words do the shouting.",
      process: [
        { title: "Idea", text: "One line, turn it up, told with a volume knob and three garments." },
        { title: "3D", text: "The clothes hang, swing and cast shadows on sets built in code, filmed with a lens that has real blur and depth of field." },
        { title: "Film", text: "Each line is solid 3D lettering with its own move: it burns, bounces, drags or slams. Voice, score and effects are generated with ElevenLabs." },
      ],
      result: null,
      gallery: [
        { src: hushlessLook, alt: "The T-shirt, trousers and hoodie on three posters: Wear one. Clash two. Stack all three." },
        { src: hushlessDark, alt: "The trousers in the dark, with only their white piping glowing" },
        { src: hushlessHood, alt: "The torn red hoodie with its skull print, close up in red light" },
        { src: hushlessRail, alt: "The hoodie, T-shirt and trousers on one black rail" },
        { src: hushlessTee, alt: "The black flame T-shirt on a concrete wall" },
        { src: hushlessName, alt: "The Hushless name standing in the dark on a polished floor" },
      ],
    },
    film: {
      concept: "A quiet grey wardrobe, and somebody turns the volume up. Three garments arrive on the beat.",
      script: ["Your wardrobe has been awfully quiet.", "Same grey. Same cut. Same hush.", "So… turn it up.", "Wear one. Clash two. Stack all three.", "You won’t need to say a word.", "They’ll hear you coming."],
      techniques: "Sets, lights and camera are built in real-time 3D and rendered frame by frame, with lens blur, depth of field and motion blur. Every garment moves like cloth in a draught: the shoulders stay on the hanger while the body billows.",
      typography: "Each line is solid 3D lettering with its own move. It burns, bounces, drags or slams, and lands on the beat.",
      sound: "Voice, score and effects generated with ElevenLabs, mixed to −14.7 LUFS for social platforms.",
    },
  },
  {
    ...base,
    id: "demo-clothing-store",
    slug: "clothing-store",
    title: "Clothing store",
    description: "One T-shirt, one wall, and late afternoon sun.",
    category: "websites",
    kind: "E-commerce",
    classification: "demonstration",
    tools: ["Blender", "HTML and CSS"],
    featuredOrder: 5,
    homepageOrder: null,
    cover: {
      type: "image",
      image: { src: clothingStore, alt: "A clothing shop’s home page: a black T-shirt with white flames hangs on a sunlit concrete wall, beside the words Wear it loud" },
    },
    story: {
      overview: "The home page of a clothing shop I made up. It is a demonstration, not work for a client.",
      purpose: null,
      contribution: "The layout, and the room behind it: the wall, the rail and the sunlight are modelled and lit in 3D, with the clothes set into it.",
      direction: null,
      process: [],
      result: null,
      gallery: [{ src: campaign, alt: "A torn red hoodie, a black flame T-shirt and wide black trousers on a steel rail in a concrete room" }],
    },
  },
  {
    ...base,
    id: "demo-outfit-planner",
    slug: "outfit-planner",
    title: "Outfit planner",
    description: "Your wardrobe on your phone, and tomorrow’s outfit already chosen.",
    category: "web-applications",
    kind: "Mobile web application",
    classification: "demonstration",
    tools: ["Blender", "HTML and CSS"],
    featuredOrder: 4,
    homepageOrder: null,
    cover: {
      type: "image",
      image: { src: outfitPlanner, alt: "Two phones in front of a clothing rail, showing an outfit and a wardrobe of five pieces" },
    },
    story: null,
  },
  {
    ...base,
    id: "demo-storefront",
    slug: "online-storefront",
    title: "Online storefront",
    description: "A shop layout where the product leads and the interface stays out of the way.",
    category: "websites",
    kind: "E-commerce",
    classification: "demonstration",
    tools: [],
    featuredOrder: null,
    homepageOrder: 1,
    cover: { type: "art", art: "storefront" },
    story: null,
  },
  {
    ...base,
    id: "demo-mobile",
    slug: "booking-app",
    title: "Booking app",
    description: "Choosing a date, a time and a service in three short steps.",
    category: "web-applications",
    kind: "Mobile web application",
    classification: "demonstration",
    tools: [],
    featuredOrder: null,
    homepageOrder: 2,
    cover: { type: "art", art: "mobile" },
    story: null,
  },
  {
    ...base,
    id: "demo-dashboard",
    slug: "operations-dashboard",
    title: "Operations dashboard",
    description: "One screen for a team to see what is moving and what is stuck.",
    category: "web-applications",
    kind: "Business application",
    classification: "demonstration",
    tools: [],
    featuredOrder: null,
    homepageOrder: 3,
    cover: { type: "art", art: "dashboard" },
    story: null,
  },
];
