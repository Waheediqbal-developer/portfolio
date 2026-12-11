import type { Metadata } from "next";
import WorkPage from "@/components/WorkPage";
import PaperLensDemo from "@/components/demos/PaperLensDemo";

export const metadata: Metadata = { alternates: { canonical: "/work/paperlens" }, title: "PaperLens · Waheed Iqbal", description: "Ask a question about ten landmark AI papers and get an answer cited to the exact page." };

export default function Page() {
  return (
    <WorkPage id="paperlens" note="The ten papers cover reasoning (chain of thought, Tree of Thoughts, ReAct), retrieval (Self-RAG, RAPTOR, GraphRAG), fine-tuning (QLoRA, DPO) and architectures (Mistral 7B, Mamba). Click a number in the answer to see the passage it comes from. Questions the papers don't cover are declined.">
      <PaperLensDemo />
    </WorkPage>
  );
}
