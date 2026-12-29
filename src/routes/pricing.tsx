import { createFileRoute, Link } from "@tanstack/react-router";
import { PlanColumns, SiteLayout } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans";

const title = "Pricing | ReportFlow";
const description =
  "Start free with three projects. Pro is $29 a month, and Organization is $99 a month for teams of up to 25.";

export const Route = createFileRoute("/pricing")({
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
  component: Pricing,
});

const QUESTIONS = [
  [
    "Do I need to pay to try the paid plans?",
    "No. While ReportFlow is in testing, an organization owner can switch between plans at no cost. No card is requested and nothing is charged.",
  ],
  [
    "What counts as an AI report?",
    "Each report the AI writes counts once. Demo reports use template text with your figures and do not count.",
  ],
  [
    "Do the sample projects use up my limit?",
    "No. Every new organization starts with three sample projects, and they are not counted.",
  ],
  [
    "What happens if I move to a smaller plan?",
    "Your projects, data and reports stay. You can add more once you are back under the smaller plan's limit.",
  ],
] as const;

function Pricing() {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
          Start with one project. Pay when you report more.
        </h1>
        <p className="mb-12 mt-4 max-w-xl text-muted-foreground">
          All plans include project tracking, spreadsheet uploads and indicator calculations.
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
        <section className="mt-16 grid gap-8 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-2xl font-semibold tracking-tight">Plan questions</h2>
          <dl className="divide-y border-t">
            {QUESTIONS.map(([q, a]) => (
              <div key={q} className="py-5">
                <dt className="font-medium">{q}</dt>
                <dd className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </SiteLayout>
  );
}
