export type PlanId = "free" | "pro" | "organization";

/** Limits mirror public.plan_limit() in the database, which enforces them. */
export const PLANS: Record<
  PlanId,
  {
    name: string;
    price: number;
    summary: string;
    projects: number | null;
    reports: number;
    members: number;
    features: string[];
  }
> = {
  free: {
    name: "Free",
    price: 0,
    summary: "For trying ReportFlow on a small project.",
    projects: 3,
    reports: 5,
    members: 1,
    features: [
      "3 projects, plus sample projects",
      "5 AI donor reports a month",
      "Basic dashboard and charts",
      "Excel and CSV uploads",
      "CSV exports",
    ],
  },
  pro: {
    name: "Pro",
    price: 29,
    summary: "For project managers who report to several donors.",
    projects: 25,
    reports: 50,
    members: 1,
    features: [
      "25 projects",
      "50 AI reports a month",
      "Donor, narrative and visual reports",
      "Your own instructions for the AI",
      "Chart builder and indicator trends",
      "PDF, Excel and CSV exports",
    ],
  },
  organization: {
    name: "Organization",
    price: 99,
    summary: "For teams that share projects and a reporting style.",
    projects: null,
    reports: 200,
    members: 25,
    features: [
      "Unlimited projects",
      "200 AI reports a month",
      "25 team members with roles",
      "Portfolio comparison across projects",
      "Your logo and color on reports",
      "Priority support",
    ],
  },
};
export const PLAN_IDS: PlanId[] = ["free", "pro", "organization"];
export const isPaid = (plan: PlanId) => plan !== "free";
