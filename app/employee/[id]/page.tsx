import { Suspense } from "react";
import { connection } from "next/server";
import { EmployeeTimeline } from "@/components/employee-timeline";

export default function EmployeePage({ params }: PageProps<"/employee/[id]">) {
  return (
    <Suspense fallback={<main className="employee-main"><div className="timeline-card empty-state">Opening your check-ins…</div></main>}>
      <EmployeePageContent params={params} />
    </Suspense>
  );
}

async function EmployeePageContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <EmployeeTimeline employeeId={id} />;
}
