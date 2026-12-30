import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { reportsQuery } from "@/lib/data";
import { day, label } from "@/lib/format";
import { useOrg } from "@/lib/workspace";
import { DemoTag, Empty, Status } from "./bits";

export function ReportList({ projectId }: { projectId?: string }) {
  const { orgId } = useOrg();
  const { data } = useSuspenseQuery(reportsQuery(orgId, projectId));
  if (!data.length)
    return (
      <Empty
        title="No reports yet"
        text="Generate a report to get a full draft written from your recorded figures."
      />
    );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="min-w-56 pl-0">Report</TableHead>
          <TableHead>Kind</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Created</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="py-3 pl-0">
              <Link
                to="/reports/$reportId"
                params={{ reportId: r.id }}
                className="font-medium hover:underline"
              >
                {r.title}
              </Link>{" "}
              {r.is_demo && <DemoTag />}
            </TableCell>
            <TableCell className="whitespace-nowrap">{label(r.report_type)}</TableCell>
            <TableCell>
              <Status value={r.status} />
            </TableCell>
            <TableCell className="whitespace-nowrap">{day(r.created_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
