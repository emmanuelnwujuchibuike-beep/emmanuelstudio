"use client";

import { ArrowUp, ArrowUpRight, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button-classes";
import { answer, answers, findAnswer, type Answer } from "./answers";

const suggestions = answers.filter((a) => a.suggestion);

/** The heading already asks the question, so the line below it says what to do. */
const opening: Answer = { ...answer("hello"), text: "Pick one below, or ask me about the studio." };

/** Browsers only allow sound once the visitor has clicked, tapped or typed. */
const mayPlaySound = () => Boolean(navigator.userActivation?.hasBeenActive);

/** The orb's film, best first. */
const ORB = [
  { src: "/media/guide/orb.av1.mp4", type: 'video/mp4; codecs="av01.0.05M.08"' },
  { src: "/media/guide/orb.hevc.mp4", type: 'video/mp4; codecs="hvc1.1.6.L93.B0"' },
];

/**
 * The studio's guide: an orb that speaks. It asks what the visitor is doing,
 * answers questions from recordings (see answers.ts; no AI service is
 * called), and offers help once when they scroll past.
 */
export function Guide() {
  const [said, setSaid] = useState<Answer>(opening);
  const [turn, setTurn] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [offer, setOffer] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const orb = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const meter = useRef<AnalyserNode | null>(null);
  const frame = useRef(0);
  const silent = useRef(false);

  /** Plays a recording. The orb swells with the real loudness of the voice. */
  function speak(id: string) {
    if (silent.current || !mayPlaySound()) return;
    const voice = (audio.current ??= new Audio());
    voice.src = `/media/guide/${id}.mp3`;
    voice.onplaying = () => {
      setSpeaking(true);
      if (film.current) film.current.playbackRate = 1.8;
      if (!meter.current) {
        try {
          const context = new AudioContext();
          meter.current = context.createAnalyser();
          meter.current.fftSize = 512;
          context.createMediaElementSource(voice).connect(meter.current).connect(context.destination);
          void context.resume();
        } catch {
          /* The voice still plays; the orb just does not swell with it. */
        }
      }
      cancelAnimationFrame(frame.current);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) swell();
    };
    voice.onended = voice.onpause = voice.onerror = () => {
      setSpeaking(false);
      cancelAnimationFrame(frame.current);
      orb.current?.style.setProperty("--loud", "0");
      if (film.current) film.current.playbackRate = 1;
    };
    voice.play().catch(() => {});
  }

  const level = useRef(0);
  function swell() {
    const node = meter.current;
    if (!node) return;
    const samples = new Uint8Array(node.fftSize);
    node.getByteTimeDomainData(samples);
    const loud = Math.sqrt(samples.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / samples.length);
    level.current += (Math.min(loud * 4, 1) - level.current) * 0.3;
    orb.current?.style.setProperty("--loud", level.current.toFixed(3));
    frame.current = requestAnimationFrame(swell);
  }

  function say(next: Answer) {
    setSaid(next);
    setTurn((n) => n + 1);
    speak(next.id);
  }

  function ask(event: FormEvent) {
    event.preventDefault();
    const question = field.current?.value.trim();
    if (!question) return field.current?.focus();
    say(findAnswer(question));
    field.current!.value = "";
  }

  function toggleSound() {
    silent.current = !muted;
    setMuted(!muted);
    if (silent.current) audio.current?.pause();
    else speak(said.id);
  }

  const speakUp = useEffectEvent(speak);

  // Greets on arrival, offers help once when scrolled past, and rests (no
  // video, no sound) whenever it is out of sight.
  useEffect(() => {
    const element = root.current;
    const video = film.current;
    if (!element || !video) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let greeted = false;
    let offered = false;

    let timer: ReturnType<typeof setTimeout>;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        element.toggleAttribute("data-live", entry!.isIntersecting);
        if (entry!.isIntersecting) {
          if (!still && !saving) {
            // The smallest file the browser can play: AV1, else HEVC (Safari), else H.264.
            if (!video.hasAttribute("src"))
              video.src =
                ORB.find((o) => video.canPlayType(o.type))?.src ?? "/media/guide/orb.mp4";
            video.play().catch(() => {});
          }
          setOffer(false);
          if (!greeted) {
            greeted = true;
            speakUp("hello");
          }
        } else {
          video.pause();
          const past = entry!.boundingClientRect.bottom < 0;
          if (greeted && past && !offered) {
            offered = true;
            setOffer(true);
            timer = setTimeout(() => setOffer(false), 14000);
            speakUp("help");
          } else audio.current?.pause();
        }
      },
      { threshold: 0.15 },
    );
    watcher.observe(element);
    return () => {
      watcher.disconnect();
      clearTimeout(timer);
      audio.current?.pause();
      video.pause();
      cancelAnimationFrame(frame.current);
      setOffer(false);
    };
  }, []);

  const words = said.text.split(" ");
  const pace = (said.seconds * 1000) / words.length;

  return (
    <>
      <div ref={root} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-6">
          <div ref={orb} className="orb" data-speaking={speaking || undefined}>
            <video ref={film} aria-hidden tabIndex={-1} muted loop playsInline preload="none" />
          </div>
        </div>

        <div className="flex flex-col items-start gap-7 lg:col-span-6">
          <h2 id="guide-title" className="home-title">
            What are you <span className="type-editorial">doing today?</span>
          </h2>

          <div className="min-h-[9.5rem] w-full max-w-[34rem] sm:min-h-[7.5rem]">
            <div className="sr-only" aria-live="polite">
              {said.text}
            </div>
            <p key={turn} aria-hidden className="type-h3 leading-snug" data-guide-answer={said.id}>
              {words.map((word, i) => (
                <span key={i} className="guide-word" style={{ "--d": `${Math.round(i * pace * 0.9)}ms` } as CSSProperties}>
                  {word}{" "}
                </span>
              ))}
            </p>
            {said.link ? (
              <Link href={said.link.href} className={`${buttonClasses({ size: "sm" })} mt-4`}>
                {said.link.label}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            ) : null}
          </div>

          <ul aria-label="Suggestions" className="flex flex-wrap gap-2">
            {suggestions.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => say(item)}
                  className="type-body-sm min-h-11 cursor-pointer rounded-full border border-line-strong px-4 transition-colors duration-(--duration-fast) hover:border-ink hover:bg-ink hover:text-canvas"
                >
                  {item.suggestion}
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={ask} className="flex w-full max-w-[34rem] items-center gap-2 rounded-full border border-ink-muted bg-canvas-raised p-1.5 pl-5 focus-within:border-ink">
            <label htmlFor="guide-question" className="sr-only">
              Ask a question
            </label>
            <input
              id="guide-question"
              ref={field}
              maxLength={160}
              autoComplete="off"
              enterKeyHint="send"
              placeholder="Ask about a website, a video, a price…"
              className="type-body min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-muted"
            />
            <button type="submit" className={buttonClasses({ size: "icon" })}>
              <ArrowUp className="size-5" aria-hidden />
              <span className="sr-only">Ask</span>
            </button>
          </form>

          <div className="type-body-sm flex flex-wrap items-center gap-x-5 gap-y-1 text-ink-secondary">
            <button type="button" onClick={toggleSound} aria-pressed={muted} className="inline-flex min-h-11 cursor-pointer items-center gap-2 hover:text-ink">
              {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
              {muted ? "Voice off" : "Voice on"}
            </button>
            <span>Answers are recorded, not typed by AI.</span>
          </div>
        </div>
      </div>

      {offer ? (
        <div role="status" className="guide-offer">
          <button
            type="button"
            onClick={() => {
              setOffer(false);
              root.current?.scrollIntoView({ block: "center" });
              field.current?.focus({ preventScroll: true });
              say(answer("help"));
            }}
            className="flex min-h-11 cursor-pointer items-center gap-3 pl-1 text-left"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/guide/orb.webp" alt="" width={44} height={44} className="size-11 rounded-full" />
            <span className="type-body-sm font-medium">Need help with something?</span>
          </button>
          <button type="button" onClick={() => setOffer(false)} className="grid size-11 cursor-pointer place-items-center rounded-full">
            <X className="size-4" aria-hidden />
            <span className="sr-only">Dismiss</span>
          </button>
        </div>
      ) : null}
    </>
  );
}
