/**
 * The routing table: which forms exist, and where each one's notification goes.
 *
 * **This is content, not secrets.** It is committed on purpose — a routing
 * change is a reviewable diff rather than a dashboard click nobody can audit
 * later. Credentials live in Vercel env; nothing here is sensitive.
 *
 * Every form on the site posts to `/api/lead` with a `list` field. A list that
 * is not in this table is REJECTED — an unknown list means either a typo or a
 * form we forgot to register, and silently accepting it would put submissions
 * somewhere nobody looks.
 *
 * **The waitlist is not special in KIND.** Sheet plus notification, exactly like
 * every other form — no list-provider sync, no double opt-in, no campaign send.
 * Those are a future capability, tracked on ClickUp 868kkt2eu and deliberately
 * out of scope (FW-3975). It gets its own TAB rather than its own pipeline,
 * because the difference is when a human reads it, not how it is handled.
 */
export interface LeadList {
  /** Human label, used in the notification subject. */
  label: string;
  /** Which tab in the workbook this list's rows land on. */
  tab: SheetTab;
  /** Where the notification email goes. */
  notify: string;
  /**
   * Shown to the submitter and RECORDED WITH THE ROW.
   *
   * Storing the promise alongside the address is what makes the league email
   * defensible in October: we can say exactly what this person agreed to and
   * when, rather than reconstructing it from whatever the page says by then.
   * It lives here rather than in the component so the promise and the record
   * cannot drift apart.
   */
  consent?: string;
  /**
   * Fields this list collects that have NO column of their own, folded into
   * `message` as labelled lines before the row is written.
   *
   * **This is a deliberate trade, not a shortcut.** Adding a column to
   * `SHEET_COLUMNS` is the better answer for anything a reader will want to sort
   * or filter on — but it is a change to the SHARED layout, so it widens every
   * data tab and cannot ship until `npm run sheet:provision` has run against the
   * live workbook. That ordering (register → provision → deploy) is not always
   * available: the careers form shipped on a day when the workbook could not be
   * touched, and folding two answers into the message column let the page go
   * live without leaving the other four forms writing rows wider than their tabs.
   *
   * The cost is honest and worth knowing: a folded field is prose, not a column.
   * Nobody can sort by it. If one of these ever needs sorting, promote it to a
   * real column and provision — do not add a sixth folded field instead.
   */
  foldIntoMessage?: [key: string, label: string][];
}

/**
 * The workbook's tabs.
 *
 * A cover page first, then one tab per KIND OF WORK — not one per form. The
 * data tabs exist because they have different rhythms and different readers:
 * `Enquiries` is worked through daily by whoever answers the phone, `Waitlist`
 * sits untouched until registration opens and is then exported in one go. A
 * venue owner can see that split in the tab strip; they would never find it in a
 * column filter.
 *
 * `Updates` is the general mailing list — the subscribe strip that sits at the
 * foot of every content page. It is a THIRD rhythm, which is why it is a third
 * tab rather than more rows on `Waitlist`. A waitlist row is a promise about one
 * named thing ("we will email you when THIS league opens") and is exported once,
 * when that thing happens. An updates row is an open-ended subscription with no
 * event attached. Filing them together would mean that the day leagues open,
 * whoever exports `Waitlist` mails a few hundred people who never asked about
 * leagues — and the consent recorded on the row would not cover it.
 *
 * `Test` keeps styleguide submissions out of real data. The styleguide renders
 * live, submittable forms, and one accidental submit should not put a fake name
 * in front of someone working the enquiry list.
 *
 * ⚠️ **There is no `Applications` tab, and that is a known compromise rather
 * than an oversight.** Job applications were built with one — they are a fourth
 * rhythm and, more to the point, a fourth READER: someone hands over their work
 * history on the understanding that the person hiring reads it, not that it sits
 * on the tab the front desk has open all shift. A new tab needs
 * `npm run sheet:provision` run against the live workbook before it can ship,
 * and on the day the careers page went live (2026-09-14) that could not happen.
 * The owner chose publishing over waiting, with the trade explained.
 *
 * So `employment` files onto `Enquiries`, and the `list` column is what tells
 * an application apart from a birthday party. **If the workbook is ever
 * provisioned, move it back** — add `applications: 'Applications'` here and to
 * `DATA_TABS`, point the `employment` list at it, and promote its two folded
 * fields (`role`, `availability`) to real columns while you are there. Nothing
 * else needs to change.
 *
 * README is `Sheet1` renamed and moved to the front, so the first thing anyone
 * opening the workbook sees is an explanation rather than a grid of columns.
 */
export const TABS = {
  readme: 'README',
  enquiries: 'Enquiries',
  waitlist: 'Waitlist',
  updates: 'Updates',
  test: 'Test',
} as const;

export type SheetTab = (typeof TABS)[keyof typeof TABS];

/** The tabs that receive submissions. README is prose and never written to. */
export const DATA_TABS: SheetTab[] = [TABS.enquiries, TABS.waitlist, TABS.updates, TABS.test];

/**
 * Where a form submission is announced.
 *
 * **Live to the venue since 2026-08-30** (ship-gate launch task 1). Between
 * 2026-08-04 and then this pointed at `TESTING_INBOX` so the team could submit
 * real forms and read real notifications without putting practice enquiries in
 * front of venue staff, and without a customer's first genuine enquiry being the
 * thing that discovered a delivery bug.
 *
 * A customer enquiry now reaches someone who can answer it. The sheet is still
 * the system of record — the row is written first and a submission is never
 * reported successful unless it landed there — so a mail failure loses nothing,
 * it only delays the venue hearing about it.
 *
 * `TESTING_INBOX` is kept rather than deleted: flipping back is how you test a
 * change to the mail path without sending practice enquiries to a real business.
 * `npm run leads:check` prints a warning banner whenever it is selected, so a
 * temporary flip cannot quietly become permanent.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept as the deliberate escape hatch above
const TESTING_INBOX = 'hello@fareway.golf';
const VENUE_INBOX = 'info@lakevillelinks.com';

/**
 * Hiring, and deliberately NOT `INBOX`.
 *
 * Already published as ordinary copy on `/contact/` — a real, working address
 * the venue gave out long before this form existed, which is why the careers
 * form could be built without waiting on anyone to decide where applications go.
 *
 * Separate from the customer inbox for the same reason `Applications` is a
 * separate tab: routing it to the general inbox would put somebody's work
 * history in front of whoever is answering the phone about a birthday party.
 */
const HR_INBOX = 'hr@lakevillelinks.com';

const INBOX = VENUE_INBOX;

export const LEAD_LISTS: Record<string, LeadList> = {
  event: {
    label: 'Event enquiry',
    tab: TABS.enquiries,
    notify: INBOX,
  },
  /**
   * Lessons. An ENQUIRY, not a waitlist — nothing is being waited for and there
   * is someone who can answer today, so it takes the Enquiries tab and its daily
   * rhythm rather than sitting untouched until an export. No `consent` line
   * either: this is a reply to a question the visitor asked, not permission to
   * mail them later.
   *
   * The page also publishes each coach's own email and phone, and keeps doing
   * so. This list is the second path, for the visitor who does not want to pick
   * a coach cold — which is why `lessonFor` is the load-bearing field on the
   * row. Who the lesson is for is what decides which coach gets forwarded it.
   */
  lessons: {
    label: 'Lesson enquiry',
    tab: TABS.enquiries,
    notify: INBOX,
  },
  'league-general': {
    label: 'League waitlist (homepage)',
    tab: TABS.waitlist,
    notify: INBOX,
    consent: 'One email when registration opens. Nothing else, ever.',
  },
  'league-fall-winter-2026-lakeville': {
    label: 'League waitlist — Lakeville',
    tab: TABS.waitlist,
    notify: INBOX,
    consent: 'One email when registration opens. Nothing else, ever.',
  },
  'league-2027-winter-stillwater-scramble': {
    label: 'League waitlist — Stillwater winter 2027',
    tab: TABS.waitlist,
    notify: INBOX,
    consent: 'One email when registration opens. Nothing else, ever.',
  },
  'league-2027-winter-lakeville-wednesday-match-play': {
    label: 'League waitlist — Lakeville Wednesday winter 2027',
    tab: TABS.waitlist,
    notify: INBOX,
    consent: 'One email when registration opens. Nothing else, ever.',
  },
  'league-2027-winter-lakeville-thursday-scramble': {
    label: 'League waitlist — Lakeville Thursday winter 2027',
    tab: TABS.waitlist,
    notify: INBOX,
    consent: 'One email when registration opens. Nothing else, ever.',
  },
  'league-fall-winter-2026-stillwater': {
    label: 'League waitlist — Stillwater',
    tab: TABS.waitlist,
    notify: INBOX,
    consent: 'One email when registration opens. Nothing else, ever.',
  },
  juniors: {
    label: 'Juniors waitlist',
    tab: TABS.waitlist,
    notify: INBOX,
    consent: 'One email when junior programmes open. Nothing else, ever.',
  },
  /**
   * The general mailing list, collected by the subscribe strip at the foot of
   * every content page. ONE list key for all of them, deliberately: the strip is
   * the same offer wherever it appears, and a key per page would split one
   * mailing list across a dozen filters for no gain. The `page` column already
   * records where each row was submitted, which is the only per-page fact worth
   * having.
   *
   * The consent line is the narrowest promise the copy can honestly make, and it
   * is what the venue is bound to when they eventually send something. It is
   * stored on every row (see `LeadList.consent`) so it stays attached to the
   * address rather than living only in whatever the page said at the time.
   *
   * ⚠️ This list carries no double opt-in and no unsubscribe plumbing — there is
   * no list provider behind it, only the sheet (FW-3975, ClickUp 868kkt2eu).
   * That is fine for a small venue mailing a few times a year from their own
   * inbox, and NOT fine as a marketing automation. If this ever grows into
   * scheduled campaigns, it needs a real provider with one-click unsubscribe
   * before the first send, not after.
   */
  updates: {
    label: 'Updates subscriber',
    tab: TABS.updates,
    notify: INBOX,
    consent: 'Occasional email about leagues, events and what is on. Unsubscribe any time.',
  },
  /**
   * The employment application, from `/careers/`.
   *
   * **It asks nothing a spreadsheet should not hold.** Name, contact, the kind
   * of work they want, when they can work, and a paragraph in their own words.
   * No date of birth, no work-eligibility attestation, no
   * background-history question, no EEO monitoring fields. Every one of those is
   * a legal instrument rather than a form field: it needs an employer decision
   * and a lawyer behind it, and it would land in a spreadsheet several people
   * can open. They belong wherever the venue handles an actual offer, not on a
   * public web form. The page says as much in the open.
   *
   * No resume upload either — this pipeline is a sheet row plus a notification
   * and has no file store. The page asks for one by email to `HR_INBOX`, which
   * is the address this notification already lands in, so the two halves meet in
   * one inbox rather than in two systems.
   *
   * The consent line is narrow on purpose. An applicant is not a subscriber, and
   * nothing here may put them on the mailing list.
   */
  employment: {
    /**
     * Lakeville only. The Links employs nobody at Stillwater (owner,
     * 2026-09-14), so the form asks no venue question and records the slug
     * instead — the `venue` column on these rows is therefore always the same
     * value, which is correct rather than redundant. If Stillwater ever hires,
     * it becomes a real field again on `/careers/`.
     */
    label: 'Employment application',
    /**
     * `Enquiries`, not an `Applications` tab of its own — see the ⚠️ on TABS.
     * A compromise taken knowingly so the page could ship without widening the
     * workbook. Revisit the day `sheet:provision` can be run.
     */
    tab: TABS.enquiries,
    notify: HR_INBOX,
    consent: 'Your details are kept so we can consider you for work at The Links. Not added to any mailing list.',
    /**
     * Two answers with nowhere of their own to go. They are the most useful
     * lines on the row — what they want to do and when they can do it — so they
     * lead the message rather than trailing it. The notification email prints
     * them as their own labelled lines regardless (see `BODY_FIELDS`); this is
     * only about the spreadsheet.
     */
    foldIntoMessage: [
      ['role', 'Kind of work'],
      ['availability', 'When they can work'],
    ],
  },
  /**
   * The styleguide renders live form components for reference. It is noindexed
   * and staging-only, but the forms are real and can be submitted, so the list
   * is registered rather than 400ing in a way that makes the styleguide look
   * broken.
   *
   * ⚠️ Deliberately NOT `INBOX`. It used to be, back when `INBOX` was our own
   * testing address and "the same inbox" cost nothing. `INBOX` is now a real
   * business, and a reference page whose whole purpose is to be poked at must
   * not mail them every time someone tries a form. It lands on the Test tab and
   * tells us, which is also what makes it the safe way to exercise the mail path.
   */
  styleguide: {
    label: 'Styleguide test submission',
    tab: TABS.test,
    notify: TESTING_INBOX,
  },
};

/**
 * The sending identity.
 *
 * From `thelinks.golf` (verified in Resend) TO the venue's `lakevillelinks.com`
 * inbox. Sending ACROSS domains rather than from `lakevillelinks.com` to itself
 * avoids same-domain spoofing heuristics, and it puts the brand the venue is
 * renaming *to* on every notification they read.
 */
export const LEAD_FROM = 'The Links website <no-reply@thelinks.golf>';

/**
 * ONE column schema, shared by every data tab.
 *
 * Deliberately not per-tab: a waitlist row leaves `date` and `groupSize` empty
 * and that is fine. Divergent schemas would mean the writer needs to know which
 * columns exist where, and the first time someone adds a field to one tab and
 * not another, rows start landing in the wrong columns silently. `list` stays a
 * column even though the tab already implies it — it is what tells you WHICH
 * waitlist a row came from once they are all in one place.
 *
 * Order is APPEND-ONLY. Adding a column on the end is safe; reordering or
 * removing one silently corrupts every row written afterwards, because the
 * Sheets API appends positionally and has no idea what a header means.
 *
 * ⚠️ Adding one here is HALF the change. The live workbook's tabs are created
 * with a fixed `columnCount`, so a new column also needs
 * `npm run sheet:provision` run against the sheet — it widens each data tab and
 * rewrites the header row. Without that the append lands outside the grid and
 * every submission 400s. `scripts/provision-sheet.mjs` mirrors this list, and
 * `config.test.ts` fails if the two drift.
 */
export const SHEET_COLUMNS = [
  'timestamp',
  'list',
  'venue',
  'name',
  'email',
  'phone',
  'date',
  'groupSize',
  'message',
  'page',
  'consent',
  // Added for the lessons enquiry (FW-3999): themselves / a junior / a group.
  // Blank on every other form, exactly as `date` and `groupSize` are blank on a
  // waitlist row — one schema, per-form fields left empty, so the writer never
  // has to know which columns exist where.
  'lessonFor',
  // ⚠️ The careers form collects two more answers than there are columns here —
  // `role` and `availability`. They are folded into `message` instead (see
  // `LeadList.foldIntoMessage`) SPECIFICALLY so that this list still matches the
  // live workbook. Adding them here is the better design and is a one-line
  // change, but it widens every data tab and must not ship until
  // `npm run sheet:provision` has run. Do not add them without that.
] as const;

export type SheetColumn = (typeof SHEET_COLUMNS)[number];
