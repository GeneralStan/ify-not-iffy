import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Case studies, one Markdown file each under src/content/work.
 * Structure: docs/case-study-structure.md. Layout: Figma "Inner Page" (4110:3586), template
 * src/layouts/CaseStudy.astro.
 * Order: header (hero image, title, Role / Platform / Tools / Timeline, impact metrics), Overview,
 * Defining the problem, themed sections of numbered steps (1.0, 1.1, 2.0…), Results, Key takeaways.
 * Anything still "[TBD: …]" renders as a marked placeholder.
 */
const visual = z.object({
  /** `compare` is the light/dark slider of Leta components (Figma 4257:35298). `animation` is a
      screen recording as an animated image (AVIF first, WebP as `src`), so it plays on every phone,
      Low Power Mode included. */
  kind: z.enum(['image', 'animation', 'placeholder', 'compare']),
  src: z.string().optional(),
  /** `animation`: the animated AVIF (`src` is its animated WebP fallback). */
  avif: z.string().optional(),
  /** `animation`: the pixel size of the files, so the box is reserved before they load. */
  width: z.number().optional(),
  height: z.number().optional(),
  /** A screen recording, placed and cropped as in Figma 4192:24709. */
  screen: z.boolean().optional(),
  /** A playground demo recording: a 16:10 box (1024 x 640) the 1440 x 900 clip fills. */
  demo: z.boolean().optional(),
  /** A looping animation laid over an image, in percent of the Figma box (Overview: the Login map). */
  overlay: z
    .object({ src: z.string(), still: z.string(), alt: z.string().default(''), x: z.number(), y: z.number(), w: z.number(), ratio: z.number() })
    .optional(),
  /** Screenshots, each in a browser frame at its Figma position (x, y, w in px of the Figma box). */
  frames: z
    .array(z.object({ src: z.string(), alt: z.string().optional(), x: z.number(), y: z.number(), w: z.number(), vis: z.number().optional() }))
    .optional(),
  /** The Figma box the frames sit in, [width, height] (default 1024 x 400). */
  box: z.tuple([z.number(), z.number()]).optional(),
  /** Phones (under 768): a picture laid out for the taller frame, its box and optional overlay (%). */
  mobile: z
    .object({
      src: z.string(),
      box: z.tuple([z.number(), z.number()]),
      overlay: z.object({ src: z.string(), still: z.string(), x: z.number(), y: z.number(), w: z.number(), ratio: z.number() }).optional(),
    })
    .optional(),
  /** Phones: framed screens sit one above the other at their own width, 16 apart. */
  stack: z.boolean().optional(),
  /** Phones: a note beside the phone layers (M-Pesa 1.2), in px of the phone frame. */
  note: z.object({ src: z.string(), x: z.number(), y: z.number(), w: z.number() }).optional(),
  /** Phone mockups as their own layers over the box background (`src`), so each can move in on
      its own (docs/case-study-structure.md, "Phone layers"). x, y, w, h in px of the 1024 x 400
      Figma box; `from` is the side it enters from. */
  phones: z
    .array(
      z.object({
        src: z.string(),
        /** The same phone at its full height (desktop's is cut by the box) and where it sits on phones. */
        full: z.object({ src: z.string(), x: z.number(), y: z.number(), w: z.number(), h: z.number(), clip: z.number() }).optional(),
        x: z.number(),
        y: z.number(),
        w: z.number(),
        h: z.number(),
        from: z.enum(['below', 'above']).default('below'),
        /** An animation over part of the phone, in % of the phone (the broadcast pulse). */
        overlay: z
          .object({ src: z.string(), still: z.string(), x: z.number(), y: z.number(), w: z.number(), ratio: z.number() })
          .optional(),
        /** Animated "..." over a heading: the static dots are covered and three dots load in turn.
            All in px of the phone image (`vb`, its 2x export). */
        dots: z
          .object({
            vb: z.tuple([z.number(), z.number()]),
            cover: z.tuple([z.number(), z.number(), z.number(), z.number()]),
            cx: z.tuple([z.number(), z.number(), z.number()]),
            cy: z.number(),
            r: z.number(),
          })
          .optional(),
      }),
    )
    .optional(),
  alt: z.string().default(''),
  label: z.string().optional(),
  caption: z.string().optional(),
});

/** A full-width image block, or two side by side (e.g. Before / After), each with its own caption. */
const block = z.union([visual, z.object({ pair: z.tuple([visual, visual]) })]);

/** Line icons for "What we uncovered" (Figma 4110:3586). */
const findingIcon = z.enum(['eye-off', 'zap-off', 'phone-off', 'hand-tap', 'credit-card-off', 'sunset']);

/** A word-for-word quote, attributed by role and context, never by name ("Dispatcher, grocery client"). */
const quote = z.object({ text: z.string(), by: z.string().optional() });

const step = z.object({
  title: z.string(),
  /** Optional: the usability heuristic or design principle the step shows ("Error prevention"). */
  principle: z.string().optional(),
  /** About 100 words: problem and evidence, the option dropped and why, what was built, the result. */
  body: z.string(),
  visuals: z.array(block).default([]),
  /** Optional paragraph under the visuals (M-Pesa 1.0, 1.1, 3.0): what the images led to. */
  after: z.string().optional(),
  /** Optional pull quote beside the step it proves; at most one per case study. */
  quote: quote.optional(),
});

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string().refine((value) => value.trim().split(/\s+/).length <= 15, {
      message: 'Title is 15 words max',
    }),
    name: z.string(),
    /** Work card and meta description. */
    summary: z.string(),
    order: z.number(),
    /** Not written yet: the work card shows Coming Soon and doesn't open, and other case studies'
        Previous / Next links skip it. */
    comingSoon: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
    facts: z.object({
      role: z.string(),
      platform: z.string(),
      tools: z.string(),
      timeline: z.string().optional(),
    }),
    /** Impact metrics under the meta row: two to four measured results, each shown only here. */
    metrics: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .max(4, { message: 'Two to four impact metrics' })
      .default([]),
    hero: visual,
    overview: z.object({
      body: z.string(),
      visuals: z.array(block).default([]),
    }),
    problem: z.object({
      body: z.string().optional(),
      /** "What we uncovered": the findings that define the problem (three in the layout). */
      findings: z
        .array(
          z.object({
            icon: findingIcon.optional(),
            title: z.string(),
            body: z.string(),
            /** Where it came from, said plainly ("Timed usability sessions"). */
            source: z.string().optional(),
          }),
        )
        .default([]),
      /** Problem statement card: a How Might We line, with an optional illustration (top right). */
      hmw: z.string().optional(),
      hmwImage: z.string().optional(),
      visuals: z.array(block).default([]),
    }),
    /** Themed sections ("How I built it", "Acting on delays"…), each a run of numbered steps. */
    sections: z
      .array(
        z.object({
          title: z.string(),
          /** Shorter label for the side nav, when the title is long ("Faster workflows"). */
          nav: z.string().optional(),
          steps: z.array(step).min(1),
        }),
      )
      .min(1),
    /** Results, always before Key takeaways: status, what people said (quote cards), at most one
        projected line. The heading can be renamed ("Feedback" in the Leta wireframe). */
    results: z
      .object({
        title: z.string().default('Results'),
        status: z.string().optional(),
        /** Groups quotes under their source when individual attribution isn't known ("From dispatchers and ops:"). */
        quotesFrom: z.string().optional(),
        quotes: z.array(quote).max(3).default([]),
        projected: z.string().optional(),
      })
      .optional(),
    /** Two or three: a title and its paragraph(s) (the moment, what didn't work, what changed).
        A blank line in the body starts a new paragraph. */
    takeaways: z.array(z.object({ title: z.string(), body: z.string() })).min(1).max(3),
  }),
});

export const collections = { work };
