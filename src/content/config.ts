import { defineCollection, z, type SchemaContext } from 'astro:content';

const brandColor = z.enum([
  'watermelon',
  'pink',
  'grape',
  'lavender',
  'banana',
  'gold',
  'mint',
  'teal',
  'blue',
  'offWhite',
  'softBlack',
]);

const postSchema = ({ image }: SchemaContext) =>
  z.object({
    title: z.string(),
    shortName: z.string().optional(),
    description: z.string(),
    datePublished: z.date(),
    author: z.string(),
    heroBgColor: brandColor,
    heroImage: image().optional(),
    heroImageAltText: z.string().optional(),
    featured: z.boolean().default(false),
    indexImage: image().optional(),
    indexImageAltText: z.string().optional(),
    indexTitle: z.string().optional(),
    indexDescription: z.string().optional(),
    metaData: z
      .object({
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        shareImage: image().optional(),
        twitterCardType: z.enum(['summary', 'summary_large_image']).optional(),
      })
      .optional(),
  });

// ── Collections ───────────────────────────────────────────────────────────────

const blog = defineCollection({ type: 'content', schema: postSchema });

const articles = defineCollection({ type: 'content', schema: postSchema });

const caseStudies = defineCollection({
  type: 'content',
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      shortName: z.string().optional(),
      description: z.string(),
      slideshowDescription: z.string().optional(),
      heroBgColor: brandColor.optional(),
      heroImage: image().optional(),
      heroImageAltText: z.string().optional(),
      cardImage: z.string().optional(),
      cardImageAltText: z.string().optional(),
      slideshowImage: z.string().optional(),
      slideshowImageAltText: z.string().optional(),
      industry: z.string().optional(),
      technologies: z.string().optional(),
      status: z.string().optional(),
      gridOrder: z.number().optional(),
      slideshowOrder: z.number().optional(),
      published: z.boolean().default(false),
      metaData: z
        .object({
          metaTitle: z.string().optional(),
          metaDescription: z.string().optional(),
          shareImage: image().optional(),
          twitterCardType: z.enum(['summary', 'summary_large_image']).optional(),
        })
        .optional(),
    }),
});

// Free-form markdown pages, editable in TinaCMS and rendered at /pages/[slug]/.
const pages = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    metaData: z
      .object({
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
      })
      .optional(),
  }),
});

// ── Venue collections ─────────────────────────────────────────────────────────
// The Links runs two venues. Venue is a DIMENSION of the site, not a fork of it:
// one set of topic pages, each carrying a venue column or a venue-prefixed row.
// See marketing/websites/the-links/sitemap.md §1.

/** One row of opening hours. `closed` wins over the times. */
const hoursRow = z.object({
  day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
  opens: z.string().optional(), // "12:00" 24h, for schema.org
  closes: z.string().optional(),
  closed: z.boolean().default(false),
});

const venues = defineCollection({
  type: 'data',
  schema: z.object({
    name: z.string(), // "The Links of Lakeville"
    shortName: z.string(), // "Lakeville" — used in the switcher
    slug: z.string(),
    order: z.number().default(0),
    streetAddress: z.string(),
    addressLocality: z.string(),
    addressRegion: z.string().default('MN'),
    postalCode: z.string(),
    phone: z.string(),
    /**
     * Set when the published number is believed-but-unverified. Renders the
     * gap system's "Pending confirmation" tag beside the number everywhere it
     * appears. Clear it the moment the venue confirms — a permanent caution tag
     * stops being read.
     */
    phoneNote: z.string().optional(),
    email: z.string().optional(),
    /**
     * ⚠️ Leave these EMPTY unless the coordinates come from the venue itself
     * (their Google Business Profile pin, or a pin they have confirmed).
     * `VenueSchema` only emits `GeoCoordinates` when both are present, and a
     * geocode we invented is worse than no geo at all: a wrong point in
     * `LocalBusiness` schema sends people to the wrong building, and four
     * decimal places asserts a precision nobody here has earned. Both venues
     * shipped invented coordinates until 2026-08-03; Lakeville's was ~2 miles
     * from the actual address. Google geocodes fine from `address` alone.
     * See truth-audit.md §U17.
     */
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    bays: z.number(),
    simulator: z.string().default('GolfZon'),
    /**
     * schema.org types for this venue. Lakeville is also a BarOrPub (full bar);
     * Stillwater's F&B belongs to its host, so it is not.
     */
    schemaTypes: z.array(z.string()).default(['SportsActivityLocation']),
    /** Set when the venue sits inside another business (Stillwater Bowl & Lounge). */
    containedInPlace: z.string().optional(),
    bookingUrl: z.string().url(),
    mapUrl: z.string().url().optional(),
    /**
     * The venue's own Google Business Profile, emitted as `sameAs` in its
     * LocalBusiness schema so search engines tie the page to the map listing
     * (FW-7321). Use the stable `kgmid` form, not a share.google short link,
     * which is a redirect Google can change.
     */
    googleProfileUrl: z.string().url().optional(),
    openedYear: z.number().optional(),
    /**
     * The venue's own one-line positioning, restored from the client's live site
     * 2026-08-04 (FW-4000): Stillwater's "Your New Local Clubhouse on the
     * East-Side", Lakeville's "Your south metro clubhouse".
     *
     * "Clubhouse" is the CLIENT'S word for both venues, on two different pages of
     * their own site — checked before adopting, per the commit-753fe00 rule about
     * not inheriting a reference site's vocabulary as IA. Sentence case here
     * because headings on this site are sentence case (FW-3967); caps is reserved
     * for the 12px label role.
     */
    tagline: z.string().optional(),
    intro: z.string().optional(),
    /**
     * The venue's own feature blocks, in its own order. Stillwater's live page
     * carries three and ours carried none, which is why Stillwater was the only
     * page on this site SHORTER than the client's (324 words to our 294).
     *
     * ⚠️ Each `body` must survive the truth audit on its own. St Andrews named as
     * a playable course is deliberately NOT reproduced here — the course list is
     * marked *Not yet set* on /simulators because we do not have one.
     *
     * ⚠️ Stillwater's league body was a KNOWN DIVERGENCE for one day and is no
     * longer one. Keeping the history because it is the reason the wording is
     * what it is: on 2026-09-04 CJ directed that Stillwater carry Lakeville's
     * league body — "some of the most sought after and fun leagues in the area" —
     * at a point when Stillwater had never run a league season and its own league
     * record said so, and was shown that contradiction before choosing it. Later
     * the same day CJ supplied the 2026 fall lineup, which opened registration at
     * Stillwater for the first time (`leagues/2026-fall-stillwater-scramble.json`,
     * `state: 'open'`). The venue page and the league page now agree, so there is
     * nothing left to reconcile — but if the Stillwater league is ever pulled,
     * this body goes back to claiming a record the site cannot support. Check it
     * then rather than assuming it is still safe.
     */
    highlights: z
      .array(
        z.object({
          title: z.string(),
          body: z.string(),
        }),
      )
      .default([]),
    hours: z.array(hoursRow).default([]),
    hoursNote: z.string().optional(),
    /**
     * Standing annual closures, by name rather than by date.
     *
     * Deliberately not dates: these recur every year, and a date list would go
     * stale the moment the calendar turns. The client's instruction (2026-08-04)
     * is to publish them "regardless of where they fall this year" — so they are
     * stated as a standing rule beside the hours, not reconciled against the
     * current week's schedule. Nobody should drive to a locked door.
     */
    closedHolidays: z.array(z.string()).default([]),
    amenities: z.array(z.string()).default([]),
    /**
     * Set false when a field on this venue is inherited/assumed rather than
     * confirmed by the client. Surfaces a build warning and a CMS note; never
     * publish an unverified venue fact silently.
     */
    verified: z.boolean().default(false),
    /**
     * Set true once the CURRENT `hours` rows have been confirmed by the venue
     * (CJ confirmed both venues' summer hours 2026-09-01). Deliberately
     * narrower than `verified`: a venue can have its hours confirmed while
     * other fields (phone, map pin, capacity, etc.) are still outstanding —
     * flipping the broader `verified` flag in that state would silently clear
     * the pre-launch note on the venue page for facts that are NOT confirmed.
     * Gates only the "Hours being confirmed" tag on the homepage.
     *
     * Not yet exposed in the Tina CMS (`tina/config.ts`) — adding it there
     * needs a `tina:lock` regeneration this machine can't run. Ask a
     * developer, or hand-edit here, until that's wired up.
     */
    hoursVerified: z.boolean().default(false),
    needsFromClient: z.array(z.string()).default([]),
  }),
});

/**
 * Leagues. The playbook's highest-value page type and the worst-executed in the
 * corpus: 46% of league pages offer no way to register and exactly ZERO of 126
 * audited sites offered a waitlist. `state` drives all three behaviours and must
 * never produce a dead end. See playbook-core.md §5.
 */
const leagues = defineCollection({
  type: 'data',
  schema: z.object({
    name: z.string(),
    venue: z.enum(['lakeville', 'stillwater', 'both']),
    order: z.number().default(0),
    /** open = register now · full = waitlist · between = notify me */
    state: z.enum(['open', 'full', 'between']),
    /**
     * Whether this row is a season you can still act on, or one that has already
     * run and is shown for reference.
     *
     *   live     the season ahead — `state` decides the action
     *   archive  last season's published spec, drawn DISABLED and not registerable
     *
     * The disabled treatment is a DATA STATE, deliberately, not a branch in
     * `leagues.astro`. Lakeville has four archived leagues today and the client
     * flips them to `live` in Tina when the 2026 lineup lands; a page that
     * hardcoded "the first four blocks are historical" would have to be edited by
     * us to do that, which is the thing the collection exists to avoid.
     */
    status: z.enum(['live', 'archive']).default('live'),
    oneLiner: z.string(), // "Eight weeks. Two-person teams. Wednesday nights."
    beginnerNote: z.string(), // required — 67% of the corpus omits this
    /**
     * All six season facts are OPTIONAL, and an absent one is not a defect.
     *
     * `format` used to be required, which forced the content to carry the string
     * "TBC" — and "TBC" printed in a value slot is the flat-page behaviour the
     * gap system replaces. An undecided fact now renders as a `GapCell` marked
     * *Not yet set*: same label, same size, an em-dash where the value goes. The
     * page says "the venue has not decided this yet" instead of shipping a
     * placeholder that looks like an unfinished page.
     *
     * Do not reintroduce sentinel strings ("TBC", "STUB", "-") in these fields.
     * Leave the field out; the page knows what to draw.
     */
    format: z.string().optional(),
    night: z.string().optional(),
    startDate: z.string().optional(),
    /** How full a league is, e.g. "75% full". Shown in brackets beside the name. Blank shows nothing when open, and FULL when full. */
    fillNote: z.string().optional(),
    weeks: z.number().optional(),
    /**
     * The LEAGUE ENTRY FEE — what it costs to join. Not the skins pot.
     *
     * It is unknown for every league we have a document for, and it stays empty
     * so the page draws the *Not yet set* mark. Do not be tempted to fill it from
     * the dollar figure in the archived specs: see `skins`.
     */
    price: z.string().optional(),
    /**
     * The SKINS BUY-IN — a side pot, paid once at the start of the season, on top
     * of whatever joining costs.
     *
     * This field exists because the four archived Lakeville specs each state a
     * per-team dollar figure and NONE of them states an entry fee. Every document
     * says "Skins - to be paid at beginning of the season, $X per team". Putting
     * that figure in `price` would tell a customer the league costs $64 to join,
     * which they find out is wrong at the till — the worst place to find out.
     * Two fields, so the page can only ever say which one it means.
     */
    skins: z.string().optional(),
    prizes: z.string().optional(),
    registerUrl: z.string().url().optional(),
    /**
     * The line under the facts. On a `live` between-seasons row it says when
     * registration is expected to open; on an `archive` row it is the check-back
     * ("Check back for the updated 2026 fall schedule."). Same slot, because it
     * answers the same question: what happens next.
     */
    nextSeasonNote: z.string().optional(),
    standingsUrl: z.string().url().optional(),
    season: z.string(), // every dated page carries its season + year
    published: z.boolean().default(true),
  }),
});

/**
 * Memberships. Two unlike products that the page deliberately gives DIFFERENT
 * GRAMMARS, which is why one collection carries both and `kind` decides how a
 * row is drawn:
 *
 *   monthly  a recurring subscription  → card comparison
 *   flex     a prepaid bank of hours   → fuel gauge
 *
 * An hour bank is a punch card, not a SaaS plan, and drawing it as a third and
 * fourth pricing card was the thing that made the old page read as four
 * near-identical boxes (SUBPAGE-EXPLORATION.md §"What each page committed to").
 *
 * **Prices are NUMBERS here, not strings.** The per-hour figure a buyer uses to
 * compare a bank against the $35 walk-up rate is arithmetic on the venue's own
 * price, so the page divides rather than storing a second number that can drift
 * out of agreement with the first. Store 399, not "$399".
 */
const memberships = defineCollection({
  type: 'data',
  schema: z.object({
    name: z.string(),
    kind: z.enum(['monthly', 'flex']),
    order: z.number().default(0),
    venue: z.enum(['lakeville', 'stillwater', 'both']).default('both'),
    /**
     * Marks the tier the page recommends. `recommendedNote` must state a REASON
     * the customer can check — "$149 ÷ $35 pays back after about 4¼ hours a
     * month" — never "Most popular", which is a claim about other people that a
     * buyer cannot verify and we have no data for.
     */
    recommended: z.boolean().default(false),
    recommendedNote: z.string().optional(),
    published: z.boolean().default(true),

    // ── monthly ──
    price: z.number().optional(),
    cadence: z.string().optional(),
    forWho: z.string().optional(),
    includes: z.array(z.string()).default([]),

    // ── flex ──
    /** When these hours can be used. The restriction IS the product. */
    window: z.string().optional(),
    /**
     * True when a tier is limited by age (the Junior hour package is 13–18).
     *
     * It exists so a "from $X an hour" headline cannot quote a price most
     * readers are not eligible for. The Junior bank is the cheapest per hour on
     * the page by some way, and an adult reading "Hour packages from $20.81" and
     * then finding they cannot buy it has been misled by arithmetic that was
     * technically correct.
     */
    ageRestricted: z.boolean().default(false),
    banks: z
      .array(
        z.object({
          hours: z.number(),
          price: z.number(),
        }),
      )
      .default([]),
  }),
});

/** A rate card for one season. Seasonality is a FIELD, never a second page. */
const rates = defineCollection({
  type: 'data',
  schema: z.object({
    season: z.string(), // "Summer 2026"
    order: z.number().default(0),
    effectiveFrom: z.string().optional(),
    effectiveTo: z.string().optional(),
    current: z.boolean().default(false),
    /**
     * The note a CUSTOMER reads under the table. Customer language only — what
     * the price means, which venue it covers, what is not settled yet.
     *
     * Anything addressed to us goes in `buildNote` instead. This field renders
     * in production; that one does not.
     */
    note: z.string().optional(),
    /**
     * The note WE read. Rendered through `StubNote`, so it appears on staging
     * (`PUBLIC_SITE_NOINDEX=true`) and emits nothing in production.
     *
     * It exists because both rate cards used to carry their internal to-do
     * inside `note`: the winter card opened "STUB - winter pricing has not been
     * supplied by the client … This page cannot go live without it", and the
     * summer card ended "Confirm which is right." Both shipped to customers
     * (FW-4013). Two audiences, two fields.
     */
    buildNote: z.string().optional(),
    rows: z
      .array(
        z.object({
          label: z.string(),
          /**
           * HTML text, never an image — and OPTIONAL, because an unset price is
           * not a defect.
           *
           * It used to be required, which forced the winter card to carry the
           * string "TBC" in a price cell with "Needs client input" beside it,
           * printed to customers. That is the flat-page behaviour the gap system
           * replaced on `leagues` (see the note on `format` above), and the same
           * fix applies here: leave the field out and `RatesTable` draws a
           * *Not yet set* mark in the price slot.
           *
           * Do not reintroduce sentinel strings ("TBC", "STUB", "-") here.
           */
          price: z.string().optional(),
          eligibility: z.string().optional(), // price cards carry their own windows
          venue: z.enum(['lakeville', 'stillwater', 'both']).default('both'),
        }),
      )
      .default([]),
  }),
});

/**
 * HTML menu, never a PDF and never a PNG.
 *
 * The source was six PNGs — plus a seventh "NEW MENU ITEMS!" graphic on the same
 * page — and the shape below is what those images ACTUALLY contain. Nothing here
 * was added speculatively. Three shapes, hence `layout`:
 *
 *   plates   name · description · one price   (appetisers, specialty drinks)
 *   grid     name · description · N prices    (pizzas: 14" regular vs 10" GS)
 *   choices  grouped lists with NO prices     (sauces, taps, fountain sodas)
 *
 * **No dietary field, deliberately.** The only dietary signal in the source is
 * the gluten-sensitive crust, and that is a PRICE COLUMN rather than a per-item
 * flag — every pizza is available both ways at a $2 premium. A `dietary` array
 * would have been a field we invented and then had to fill by guessing, on a
 * menu whose own footnote is "we cannot guarantee gluten free". Add one when the
 * client supplies real allergen data, not before.
 *
 * **`gaps` is how an ambiguous source gets published.** Two of the graphics give
 * the Breakfast Bowl DIFFERENT descriptions, and the Hot Italian pizza's topping
 * list stops mid-sentence on a comma. Neither is guessed and neither gets a
 * "TBD" string in a value slot: the item ships without the contested field, and
 * a `GapCell` beside the section says what is unresolved and why — the same
 * grammar as every other absence on the site (`lib/readout.ts`).
 *
 * ⚠️ **`items` order is the VENUE'S PRINT ORDER. Do not sort it.**
 *
 * It was briefly sorted high-to-low by price, which sits tidier against the
 * scoreboard price column and is a merchandising decision wearing a formatting
 * costume: descending leads with the most expensive dish, ascending anchors
 * everyone to the cheapest. Neither is ours to make silently, and a re-sort is
 * nearly invisible in review because no item and no price changes.
 *
 * The order looks arbitrary in places — pickle fries at $8 sit between $12 and
 * $11 — because the source is two graphics laid out around photographs. That
 * artefact is still the venue's own running order, and it is restored rather
 * than corrected.
 *
 * What the evidence does support is spending the FIRST and LAST slot of each
 * section deliberately: items at the extremes of a category list are up to twice
 * as popular as the same items mid-list (Dayan & Bar-Hillel 2011, 951 real
 * orders). The venue already does this — brisket burnt ends open, a dessert
 * closes — which is another reason not to overwrite it.
 *
 * Measured vs folklore, in full:
 * `fareway-brain/marketing/websites/_playbook/playbook-menu.md`
 */
const menu = defineCollection({
  type: 'data',
  schema: z.object({
    section: z.string(),
    order: z.number().default(0),
    venue: z.enum(['lakeville', 'stillwater', 'both']).default('both'),
    /** How the section is drawn. See the three shapes above. */
    layout: z.enum(['plates', 'grid', 'choices']).default('plates'),
    /** A standfirst under the section heading. Prose, not a list. */
    intro: z.string().optional(),
    /** A footnote under the section — the gluten disclaimer, a serving note. */
    note: z.string().optional(),
    /**
     * Column headings for a `grid` section. `label` is SHORT because it heads a
     * narrow numeric column (`14"`); `qualifier` is the explanation, which rides
     * above the table where it has room to be a phrase rather than being
     * squeezed into a column head that then overflows on a phone.
     */
    priceColumns: z
      .array(
        z.object({
          label: z.string(),
          qualifier: z.string().optional(),
        }),
      )
      .default([]),
    items: z
      .array(
        z.object({
          name: z.string(),
          description: z.string().optional(),
          /** `plates`: the one price. */
          price: z.string().optional(),
          /** `grid`: one price per entry in `priceColumns`, in the same order. */
          prices: z.array(z.string()).default([]),
        }),
      )
      .default([]),
    /** `choices`: unpriced lists — sauces, taps, fountain flavours. */
    choices: z
      .array(
        z.object({
          label: z.string(),
          options: z.array(z.string()).default([]),
        }),
      )
      .default([]),
    /**
     * What this section does not know, in the gap system's grammar. Never a
     * sentinel string in a value slot — see the header note.
     */
    gaps: z
      .array(
        z.object({
          label: z.string(),
          state: z.enum(['notSet', 'quoted']).default('notSet'),
          /** Overrides the default status word. One or two words. */
          word: z.string().optional(),
          reason: z.string(),
        }),
      )
      .default([]),
  }),
});

/**
 * Testimonials. 81% of the audited sim-venue corpus shows no reviews at all, so
 * this is a real differentiator — but only with attributed, real quotes. The
 * reference competitor runs three unsourced ones; we do not copy that.
 *
 * Populated 2026-08-04 (FW-4000) with four Google reviews the client already
 * publishes, attributed, on their own live site — Lucas from
 * `_ingest/raw/groups.html`, and Jeff, Anita and Rob from `_ingest/raw/home-2.html`.
 * They were treated as blocked on the client while sitting in the ingest the
 * whole time. Quotes are verbatim; nothing is tightened.
 *
 * `sourceUrl` is deliberately EMPTY on all four. We have the quote and the first
 * name as published, which is exactly what `source: "Google review"` claims — we
 * do not have the permalink to the individual review, and a link that does not
 * resolve to the quote above it is worse than no link. The per-venue Google
 * review links are already asked for (client-answers.md §14); fill them in when
 * they land.
 *
 * All four are Lakeville. Stillwater opened in 2026, has no Google Business
 * Profile on record, and therefore has no reviews to quote — the homepage band
 * shows the three highest-ordered, so it is Lakeville proof on a two-venue page.
 * That is honest, and the fix is a Stillwater GBP, not a borrowed quote.
 */
const testimonials = defineCollection({
  type: 'data',
  schema: z.object({
    quote: z.string(),
    name: z.string(),
    venue: z.enum(['lakeville', 'stillwater', 'both']).default('both'),
    source: z.string().optional(),
    sourceUrl: z.string().url().optional(),
    order: z.number().default(0),
  }),
});

/** FAQ — the AEO surface. Renders FAQPage schema; 4% of the corpus has it. */
const faq = defineCollection({
  type: 'data',
  schema: z.object({
    question: z.string(),
    answer: z.string(),
    category: z.string().default('General'),
    order: z.number().default(0),
  }),
});

export const collections = {
  blog,
  articles,
  caseStudies,
  pages,
  venues,
  leagues,
  memberships,
  rates,
  menu,
  faq,
  testimonials,
};
