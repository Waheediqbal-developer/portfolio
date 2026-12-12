import type { Metadata } from "next";
import WorkPage from "@/components/WorkPage";
import PeopleDemo from "@/components/demos/PeopleDemo";

export const metadata: Metadata = {
  alternates: { canonical: "/work/people-analytics" },
  title: "CCTV people analytics · Waheed Iqbal",
  description: "Detect, track and count people in CCTV video, with counting lines, zones, dwell-time alerts and a heatmap, running in your browser.",
};

export default function Page() {
  return (
    <WorkPage id="people" note="Pick a clip, upload your own video or turn on your webcam. Draw a counting line or a zone right on the video. Everything runs in your browser, so footage never leaves your device.">
      <PeopleDemo />
    </WorkPage>
  );
}
