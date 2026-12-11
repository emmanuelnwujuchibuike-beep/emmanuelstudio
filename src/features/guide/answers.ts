/**
 * The studio guide's answers. Everything is built in: the voice was recorded
 * in advance (public/media/guide/<id>.mp3) and questions are matched by the
 * words in them. Nothing a visitor types leaves their browser.
 *
 * Changing `text` means recording that answer again.
 */
export interface Answer {
  id: string;
  text: string;
  /** Length of the recording, which paces the words on screen. */
  seconds: number;
  link?: { label: string; href: string };
  /** A button that asks this. */
  suggestion?: string;
  /** Word beginnings that point here: "web" also finds "website". */
  words?: string;
}

export const answers: readonly Answer[] = [
  { id: "hello", text: "Hi there. What are you doing today?", seconds: 2.5, words: "hi hello hey morning afternoon evening" },
  { id: "help", text: "Need help with something?", seconds: 1.2, words: "help" },
  {
    id: "website",
    text: "Need a website? It can be designed and built from scratch, from a landing page to a full company site. The services page has the details.",
    seconds: 8.4,
    link: { label: "See services", href: "/services" },
    suggestion: "I need a website",
    words: "web site page landing shop store ecommerce commerce blog portfolio company domain online",
  },
  {
    id: "app",
    text: "Web apps, dashboards, booking systems, subscription products. If people need to sign in and get something done, it can be built here.",
    seconds: 7.7,
    link: { label: "See services", href: "/services" },
    suggestion: "I have an app idea",
    words: "app software saas dashboard booking platform system portal mobile android ios idea startup subscription admin database",
  },
  {
    id: "improve",
    text: "Already have a website or an app? It can be redesigned, repaired, made faster, or given new features. You don’t have to start again.",
    seconds: 9.7,
    link: { label: "Improve a product", href: "/improve" },
    suggestion: "Fix what I have",
    words: "fix improve repair redesign broken bug slow fast faster speed upgrade refresh feature error existing old already change",
  },
  {
    id: "video",
    text: "Commercial videos and motion graphics. Ads, product launches, explainers. There are some on the work page, ready to play.",
    seconds: 7,
    link: { label: "Watch the films", href: "/work#motion-graphics" },
    suggestion: "Make me a video",
    words: "video film ad ads advert commercial motion animat graphic promo launch explainer logo 3d",
  },
  {
    id: "maintain",
    text: "Once it’s live, it can be looked after for you. Updates, fixes and small changes, so you can get on with your business.",
    seconds: 7.3,
    link: { label: "See services", href: "/services" },
    words: "maintain maintenance update support look backup secur host monitor",
  },
  {
    id: "consult",
    text: "Not sure what to build, or which way to go? Technical consulting gives you a clear recommendation, before you spend on building anything.",
    seconds: 8.6,
    link: { label: "Start a conversation", href: "/contact" },
    suggestion: "Help me decide",
    words: "advice advise consult decide choose sure recommend opinion technolog stack strateg plan confused",
  },
  {
    id: "products",
    text: "The product catalogue is still being prepared. That’s where you’ll find ready made tools and templates.",
    seconds: 5.6,
    link: { label: "Go to products", href: "/products" },
    suggestion: "Show me products",
    words: "product template tool buy purchase catalogue catalog download licen",
  },
  {
    id: "price",
    text: "Every project is different, so the price depends on what you need. Send a short message about it, and you’ll get a proper answer.",
    seconds: 9.2,
    link: { label: "Ask about a price", href: "/contact" },
    words: "price pricing cost much budget charge quote quotation pay fee rate expensive cheap money",
  },
  {
    id: "time",
    text: "That depends on the size of the work. Say what you need, and when you need it by, and you’ll get an honest timeline.",
    seconds: 7.1,
    link: { label: "Send a message", href: "/contact" },
    words: "long time timeline deadline when quick soon week month day urgent deliver",
  },
  {
    id: "hire",
    text: "Yes, you can. The hire page shows the different ways to work together.",
    seconds: 4.4,
    link: { label: "See how to hire", href: "/hire" },
    words: "hire hiring job freelanc contract remote available employ engineer developer designer",
  },
  {
    id: "collaborate",
    text: "Got something to build together? Partnerships and joint projects are welcome. The collaborate page explains how.",
    seconds: 7.3,
    link: { label: "Collaborate", href: "/collaborate" },
    words: "collab partner together joint cofounder co-founder team invest",
  },
  {
    id: "contact",
    text: "The quickest way is the contact page. Say what you’re building, and what you need.",
    seconds: 4.4,
    link: { label: "Go to contact", href: "/contact" },
    words: "contact email mail phone call whatsapp message reach talk speak meet human person",
  },
  {
    id: "work",
    text: "Good idea. The work page has websites, apps and films. Anything marked as a demonstration was made to show what’s possible.",
    seconds: 8.2,
    link: { label: "See the work", href: "/work" },
    words: "work project example sample previous past case show browse looking look see",
  },
  { id: "unknown", text: "I’m not sure about that one. Try one of these, or send a message and you’ll get a proper answer.", seconds: 5.1, link: { label: "Send a message", href: "/contact" } },
  { id: "thanks", text: "You’re welcome. I’m right here if you need me.", seconds: 3, words: "thank thanks thx cheers great cool nice ok okay bye" },
  { id: "about", text: "I’m the studio’s guide. My answers were recorded in advance, so I can point you the right way.", seconds: 5.3, words: "you your who robot ai bot real name chatgpt siri claude gemini" },
];

export const answer = (id: string): Answer => answers.find((a) => a.id === id)!;

/** More telling words count for more: "fix my website" is about fixing. */
const weight: Record<string, number> = { improve: 3, price: 3, time: 2.5, hire: 2.5, maintain: 2.5, collaborate: 2.5, contact: 2, video: 2.5, app: 2, website: 2, consult: 2, products: 2, work: 1, thanks: 0.8, help: 0.6, about: 0.4, hello: 0.5 };

/** The recorded answer that best fits a question. */
export function findAnswer(question: string): Answer {
  const asked = question.toLowerCase().match(/[a-z0-9-]+/g) ?? [];
  let best = answer("unknown");
  let bestScore = 0;
  for (const option of answers) {
    const hints = option.words?.split(" ");
    if (!hints) continue;
    const hits = asked.filter((word) => hints.some((hint) => word === hint || (hint.length > 2 && word.startsWith(hint)))).length;
    const score = hits * (weight[option.id] ?? 1);
    if (score > bestScore) {
      best = option;
      bestScore = score;
    }
  }
  return best;
}
