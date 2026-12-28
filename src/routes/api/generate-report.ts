import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/generate-report")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleGenerateReport } = await import("@/lib/generate-report.server");
        return handleGenerateReport(request);
      },
    },
  },
});
