import { createFileRoute, Link } from "@tanstack/react-router";
import fieldVisit from "@/assets/field-visit.jpg";
import { PlanColumns, SiteLayout, StartButton } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";

const title = "ReportFlow | Donor reports from your project data";
const description =
  "Track projects, calculate indicators from Excel and CSV files, and draft donor reports with AI. For NGOs, universities and research teams.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const ROWS = [
  ["May", "Lokichar", "1,120"],
  ["Jun", "Kalokol", "1,240"],
  ["Jul", "Lodwar", "1,310"],
  ["Aug", "Kakuma", "1,390"],
];

const FEATURES = [
  [
    "Projects",
    "Keep objectives, activities, dates, budgets and challenges for every project in one place. See which are on track and which need attention.",
  ],
  [
    "Data",
    "Upload Excel and CSV files or type records in by hand. Everything stays organized by project and can be corrected at any time.",
  ],
  [
    "Indicators",
    "Set a baseline and a target. ReportFlow works out the current value and the share of the target reached, from readings or directly from a dataset.",
  ],
  [
    "Reports",
    "Get a full draft from executive summary to conclusion, written from your recorded figures. Edit any section before you share it.",
  ],
  [
    "Charts",
    "Bar charts, pie charts and trend lines for spending, progress and survey results, on screen and inside your reports.",
  ],
  [
    "Exports",
    "Send donors a PDF, hand analysts the full Excel workbook, or take a CSV into the tools you already use.",
  ],
] as const;

const AUDIENCE = [
  ["NGOs and development organizations", "One record of progress for several donors."],
  ["Universities and research institutions", "Field data and study milestones, side by side."],
  ["Consultancies and M&E teams", "The same indicator method for every client."],
] as const;

function Landing() {
  return (
    <SiteLayout>
      <section className="relative isolate overflow-hidden">
        <div className="mx-auto max-w-6xl px-5 pb-8 pt-12 lg:min-h-[640px] lg:pt-16">
          <h1 className="max-w-2xl text-[2.5rem] font-semibold leading-[1.08] tracking-tight text-primary sm:text-6xl">
            Donor reports, straight from your project data
          </h1>
          <p className="mt-5 max-w-lg text-lg text-foreground">
            Upload your spreadsheets, track every indicator and draft a complete report with AI.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <StartButton />
            <Button asChild size="lg" variant="outline">
              <Link to="/" hash="features">
                See how it works
              </Link>
            </Button>
          </div>
        </div>
        <img
          src={fieldVisit}
          alt="A field officer records a reading on a tablet beside a village water pump"
          fetchPriority="high"
          width={1536}
          height={1024}
          className="aspect-[4/3] w-full object-cover object-right lg:absolute lg:inset-0 lg:-z-10 lg:aspect-auto lg:h-full lg:object-top"
        />
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16 sm:py-24">
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
          One set of figures, from field visit to final report
        </h2>
        <p className="mt-3 max-w-xl text-muted-foreground">
          An example using the sample water project that comes with every account.
        </p>
        <div className="mt-10 grid border-y lg:grid-cols-[1fr_1fr_1.25fr] lg:divide-x">
          <div className="py-7 lg:pr-8">
            <h3 className="font-semibold">You record</h3>
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Month</th>
                  <th className="pb-2 font-medium">Village</th>
                  <th className="pb-2 text-right font-medium">People reached</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r[0]} className="border-t">
                    <td className="py-2">{r[0]}</td>
                    <td>{r[1]}</td>
                    <td className="text-right">{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t py-7 lg:border-t-0 lg:px-8">
            <h3 className="font-semibold">ReportFlow calculates</h3>
            <p className="mt-4 text-sm text-muted-foreground">People with safe drinking water</p>
            <p className="mt-1 text-6xl font-semibold tracking-tight text-primary">66%</p>
            <div className="mt-4 h-2 bg-secondary">
              <div className="h-full w-[66%] bg-primary" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">7,920 of 12,000 people</p>
          </div>
          <div className="border-t py-7 lg:border-t-0 lg:pl-8">
            <h3 className="font-semibold">You review and send</h3>
            <div className="mt-4 border-l-2 border-primary pl-4 text-sm leading-relaxed">
              <p className="font-semibold text-primary">Results and achievements</p>
              <p className="mt-1.5">
                By the end of the reporting period, 7,920 people had gained access to safe drinking
                water, 66% of the target of 12,000. Eighteen of the planned 24 community water
                committees had completed their training.
              </p>
              <p className="mt-2">
                Water quality testing is delayed and remains 40% complete.
              </p>
            </div>
          </div>
        </div>

        <dl className="mt-16 grid gap-x-12 sm:grid-cols-2">
          {FEATURES.map(([name, text]) => (
            <div key={name} className="grid gap-1 border-t py-6 lg:grid-cols-[7rem_1fr]">
              <dt className="font-semibold text-primary">{name}</dt>
              <dd className="text-sm leading-relaxed text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <h2 className="text-3xl font-semibold tracking-tight text-sidebar-primary">
            For teams that answer to donors, boards and communities
          </h2>
          <ul className="divide-y divide-sidebar-border">
            {AUDIENCE.map(([who, why]) => (
              <li key={who} className="py-5 first:pt-0 last:pb-0">
                <p className="text-lg font-medium text-sidebar-primary">{who}</p>
                <p className="mt-1 text-sm">{why}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
        <h2 className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl">Pricing</h2>
        <p className="mb-10 mt-3 text-muted-foreground">
          Every plan is free to try while ReportFlow is in testing.
        </p>
        <PlanColumns
          action={(id) => (
            <Button asChild variant={id === "pro" ? "default" : "outline"}>
              <Link to="/auth" search={{ mode: "signup" }}>
                {id === "free" ? "Start free" : `Try ${PLANS[id].name}`}
              </Link>
            </Button>
          )}
        />
      </section>
    </SiteLayout>
  );
}
