import type { Metadata } from "next";
import WorkPage from "@/components/WorkPage";
import PayrollDemo from "@/components/demos/PayrollDemo";

export const metadata: Metadata = { alternates: { canonical: "/work/payroll-agent" }, title: "Payroll agent · Waheed Iqbal", description: "A pay run for a fictional remote team, checked against the client's approved hours before anyone is paid." };

export default function Page() {
  return (
    <WorkPage id="payroll" note="Nimbus AI and its team are fictional demo data. Open a row to see what the agent found, make a decision, then prepare and approve the payments. Nothing real is paid or emailed, and Start over resets everything.">
      <PayrollDemo />
    </WorkPage>
  );
}
