import type { Metadata } from "next";
import WorkPage from "@/components/WorkPage";
import DentalDemo from "@/components/demos/DentalDemo";

export const metadata: Metadata = { alternates: { canonical: "/work/dental-xray" }, title: "Tooth segmentation on X-rays · Waheed Iqbal", description: "Find, outline and number every tooth on a panoramic X-ray, running entirely in your browser." };

export default function Page() {
  return (
    <WorkPage id="dental" note="The model runs on your device with ONNX Runtime Web. It downloads once (21 MB) and is kept in your browser for next time. Images you upload never leave your computer.">
      <DentalDemo />
    </WorkPage>
  );
}
