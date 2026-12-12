export const profile = {
  name: "Waheed Iqbal",
  role: "Applied AI Engineer",
  focus: "LLMs, agents and computer vision",
  location: "Islamabad, Pakistan",
  email: "waheed.src@gmail.com",
  whatsapp: "+92 306 5201619",
  whatsappLink: "https://wa.me/923065201619",
  github: "https://github.com/Waheediqbal-developer",
  githubUser: "Waheediqbal-developer",
  linkedin: "https://linkedin.com/in/waheed--iqbal",
  huggingface: "https://huggingface.co/Waheed007",
  availability: "Open to AI engineering roles: onsite in Islamabad/Rawalpindi or remote.",
};

export const stats = [
  { value: "5", label: "live AI apps, with code" },
  { value: "300+", label: "students taught AI" },
  { value: "2nd", label: "of 53, deep learning bootcamp" },
];

export const about = {
  paragraphs: [
    "I build AI systems that see, read and decide, and I care about the part most demos skip: measuring whether they actually work. Every project here ships with an evaluation, and every number on this page comes from one.",
    "Since December 2025 I've worked on LLM training and evaluation projects at Turing, including a Google DeepMind multimodal project. Since 2024 I've run the AI, deep learning, generative AI and agentic AI labs at GIK Institute for more than 300 students.",
  ],
  facts: [
    ["Based in", "Islamabad, Pakistan"],
    ["Now", "Turing (LLM evals), GIK Institute (Lab Engineer)"],
    ["Degree", "BS Software Engineering, CGPA 3.68"],
    ["Looking for", "AI engineering roles, onsite or remote"],
  ] as [string, string][],
};

export const pipeline = [
  {
    stage: "Perceive",
    text: "Models that turn images into structure: detection, segmentation and classification, exported to run anywhere.",
    tools: ["PyTorch", "YOLO", "Mask R-CNN", "ViT", "OpenCV", "ONNX"],
  },
  {
    stage: "Retrieve",
    text: "Grounding answers in real documents with hybrid search, rank fusion and reranking.",
    tools: ["Embeddings", "BM25", "RRF", "Cross-encoders", "pypdf"],
  },
  {
    stage: "Reason",
    text: "LLM workflows and agents that call tools, cite sources and know when to stop and ask a person.",
    tools: ["Tool calling", "Agents", "Groq", "Gemini", "Prompt design"],
  },
  {
    stage: "Evaluate",
    text: "Test sets, ablations and injected mistakes, run in CI, so a change that breaks quality can't ship.",
    tools: ["Eval suites", "Ablations", "pytest", "GitHub Actions"],
  },
  {
    stage: "Ship",
    text: "APIs and web apps that stay up on free infrastructure, with rate limits and fallbacks.",
    tools: ["FastAPI", "Next.js", "Docker", "Vercel", "Hugging Face"],
  },
];

export type Category = "Agents" | "LLM & RAG" | "Computer vision" | "Data";

export type Project = {
  id: string;
  title: string;
  tagline: string;
  category: Category;
  image?: string;
  problem: string;
  built: string;
  result: string;
  metric?: { value: string; label: string };
  stack: string[];
  demo?: string;
  model?: string;
  preview?: { before: string; after: string };
  code?: string;
  featured?: boolean;
};

export const projects: Project[] = [
  {
    id: "dental",
    title: "Tooth segmentation on X-rays",
    tagline: "Finds, outlines and numbers every tooth, in the browser.",
    category: "Computer vision",
    image: "/img/dental.webp",
    preview: { before: "/img/dental-before.webp", after: "/img/dental-after.webp" },
    problem: "Charting teeth on panoramic X-rays is slow, and generic detectors confuse left and right teeth, which changes their number.",
    built: "Compared YOLO26s, YOLO26m and YOLO11m segmentation on 598 annotated X-rays with my own tooth-level evaluation. Exported to ONNX and compressed to 21 MB so it runs entirely in the browser.",
    result: "98% of teeth found, 0.94 mask mAP@50, 89.5% numbered correctly and zero left-right mistakes. The small model matched the large ones at half the size.",
    metric: { value: "98%", label: "of teeth found" },
    stack: ["PyTorch", "YOLO26", "ONNX Runtime Web", "OpenCV"],
    demo: "/work/dental-xray",
    model: "https://huggingface.co/Waheed007/dental-teeth-yolo26s-seg",
    code: "https://github.com/Waheediqbal-developer/dental-xray-segmentation",
    featured: true,
  },
  {
    id: "paperlens",
    title: "PaperLens",
    tagline: "Cited answers from ten landmark AI papers.",
    category: "LLM & RAG",
    image: "/img/paperlens.webp",
    problem: "General chatbots answer questions about research from memory and can't show where a claim comes from.",
    built: "A RAG system over papers such as ReAct, QLoRA, DPO and Mistral 7B: hybrid BM25 and embedding search, rank fusion, cross-encoder reranking, and answers cited to the exact PDF page, with every citation verified.",
    result: "Reranking lifted retrieval of the right passage from 81% to 92% on a 30-question test set, measured in CI. Questions outside the papers are declined.",
    metric: { value: "92%", label: "evidence in top 5" },
    stack: ["BM25 + embeddings", "Cross-encoder", "FastAPI", "GitHub Actions"],
    demo: "/work/paperlens",
    code: "https://github.com/Waheediqbal-developer/paperlens",
    featured: true,
  },
  {
    id: "payroll",
    title: "Payroll agent",
    tagline: "Payroll that checks itself before anyone is paid.",
    category: "Agents",
    image: "/img/payroll.webp",
    problem: "Month-end pay for a remote team means matching every logged task against the client's approval reports by hand. One payment recorded twice adds a whole extra month of pay.",
    built: "A tool-calling agent that reads the client's reports from its own inbox, checks every task (including shared accounts) and explains each difference down to the sheet row. Paying and emailing sit behind an Approve button the model cannot press.",
    result: "Found all 14 known problems in the demo data and 98.6% of injected mistakes, with zero false alarms. Nothing is paid or sent without approval.",
    metric: { value: "98.6%", label: "injected mistakes caught" },
    stack: ["Tool calling", "Groq + Gemini", "FastAPI", "pytest", "Vercel"],
    demo: "/work/payroll-agent",
    code: "https://github.com/Waheediqbal-developer/payroll-agent",
    featured: true,
  },
  {
    id: "people",
    title: "CCTV people analytics",
    tagline: "Counts, tracks and watches zones in live video, in the browser.",
    category: "Computer vision",
    image: "/img/people.webp",
    problem: "Shops and offices record hours of CCTV that nobody watches. Owners want simple numbers: how many people came in, where they spent time, and who has been somewhere too long.",
    built: "A person detector (YOLO26n, cut to the person class and 5 MB) with a ByteTrack-style tracker I wrote and unit-tested, plus line-crossing counts, zones with dwell-time alerts and a movement heatmap. It runs on video files or a webcam entirely in the browser.",
    result: "Counted 12 of 12 line crossings correctly across four test videos, checked frame by frame, with nothing missed and no false counts. People keep their numbers through crossings and short occlusions, and 10 unit tests cover the tracker and analytics.",
    metric: { value: "12/12", label: "line crossings counted correctly" },
    stack: ["YOLO26", "Multi-object tracking", "ONNX Runtime Web", "TypeScript"],
    demo: "/work/people-analytics",
    code: "https://github.com/Waheediqbal-developer/people-analytics",
    featured: true,
  },
  {
    id: "ask",
    title: "Ask Waheed",
    tagline: "The chatbot on this site, grounded in my real experience.",
    category: "LLM & RAG",
    problem: "Recruiters skim. A portfolio should answer their questions directly, without inventing anything.",
    built: "A RAG service over my CV and projects: hybrid retrieval, answers with sources, provider fallback between Groq and Gemini, and rate limiting.",
    result: "An evaluation suite covers facts, refusals and hallucination traps, so the bot says \"I don't know\" instead of guessing.",
    stack: ["Hybrid retrieval", "FastAPI", "Groq + Gemini", "Vercel"],
    code: "https://github.com/Waheediqbal-developer/ask-waheed",
  },
  {
    id: "solar",
    title: "Solar and load forecasting",
    tagline: "Generation and demand forecasts from live weather data.",
    category: "Data",
    problem: "Solar output and electricity load swing with the weather and the season, which makes planning hard.",
    built: "Forecasting models on live weather data with engineered seasonal features.",
    result: "Reduced error (MAE) by 11% and placed 2nd of 53 at the GIKI deep learning bootcamp.",
    stack: ["Python", "scikit-learn", "Pandas"],
  },
  {
    id: "agegender",
    title: "Age and gender detection",
    tagline: "Face analysis served through a web app.",
    category: "Computer vision",
    problem: "Final year project: estimate age group and gender from a face image.",
    built: "Face detection with OpenCV and a classifier served through a Flask web app.",
    result: "92% test accuracy.",
    stack: ["OpenCV", "scikit-learn", "Flask"],
  },
];

export const experience = [
  {
    when: "Dec 2025 – now",
    short: "Turing",
    hue: "#4fd1c5",
    title: "LLM training and evaluation",
    org: "Turing · remote",
    skills: ["LLM evaluation", "Agent trajectories", "Rubric design", "Multimodal data"],
    points: [
      "LLM S3 Annotator (OpenClaw Trajectory Specialist): reviewed AI agent trajectories against hard-fail criteria and scoring rubrics.",
      "LLM Trainer, Computer Usage Data Collection: produced computer-use demonstrations for training software-operating agents.",
      "AI Quality Analyst (Personalization): quality-checked LLM outputs for personalization tasks.",
      "Google DeepMind project, assigned through Turing: data work for a multimodal assistant.",
      "MBPI Context Learning Benchmark: designed model-breaking tasks that force LLMs to reason from context, not memory.",
    ],
  },
  {
    when: "Sep 2024 – now",
    short: "GIK Institute",
    hue: "#ffb224",
    title: "Lab Engineer",
    skills: ["Deep learning", "Generative AI", "Agentic AI", "Course tooling"],
    org: "GIK Institute · Topi",
    points: [
      "Run coding labs in AI/ML, deep neural networks, generative AI and agentic AI for 300+ students.",
      "Designed hands-on labs on CNNs, Vision Transformers, diffusion models and RAG.",
      "Built course tooling (an auto-grader, a static analyzer and batch grading scripts) that automates assessment.",
    ],
  },
  {
    when: "Jul – Aug 2024",
    short: "Bootcamp",
    hue: "#a78bfa",
    title: "Deep learning bootcamp, 2nd of 53",
    skills: ["CNNs", "YOLO", "LLM fine-tuning", "Forecasting"],
    org: "GIK Institute and Asher Aziz Foundation",
    points: ["Intensive bootcamp on CNNs, YOLO, LLMs, fine-tuning and deployment; PKR 60,000 prize for the final project."],
  },
  {
    when: "2020 – 2024",
    short: "BS degree",
    hue: "#60a5fa",
    title: "BS Software Engineering",
    org: "Virtual University of Pakistan",
    skills: ["Software engineering", "Machine learning", "Web development"],
    points: ["Graduated with a CGPA of 3.68 / 4.0. Final year project: age and gender detection, 92% test accuracy."],
  },
];

export const achievements = [
  { value: "2nd of 53", text: "in the GIK Institute deep learning bootcamp, with a PKR 60,000 prize", href: "#experience" },
  { value: "300+", text: "students taught in AI, deep learning, generative AI and agentic AI labs", href: "#experience" },
  { value: "81% → 92%", text: "retrieval of the right passage in PaperLens after adding reranking", href: "/work/paperlens" },
  { value: "0", text: "left-right numbering mistakes from the tooth segmentation model, with 98% of teeth found", href: "/work/dental-xray" },
  { value: "98.6%", text: "of injected payroll mistakes caught by the agent, with zero false alarms", href: "/work/payroll-agent" },
];

export const education = [
  "BS Software Engineering, Virtual University of Pakistan (2020–2024), CGPA 3.68/4.0",
  "Machine Learning Specialization, DeepLearning.AI and Stanford (2025)",
  "Fundamentals of Deep Learning, NVIDIA DLI (2024)",
  "Generative AI with Diffusion Models, NVIDIA DLI (2024)",
];

export const services = [
  { title: "AI apps and chatbots", text: "RAG over your documents, with sources and an evaluation, deployed as an API or web app.", ask: "I'd like to talk about an AI app or chatbot." },
  { title: "Computer vision", text: "Detection, segmentation and classification models, trained, measured and exported to run anywhere.", ask: "I'd like to talk about a computer vision project." },
  { title: "Agents and automation", text: "Tool-using agents that take repetitive work off your plate, with a human approval step where it matters.", ask: "I'd like to talk about an AI agent or automation." },
  { title: "Hiring or teaching", text: "An AI engineering role, or workshops and labs on deep learning, generative AI and agents.", ask: "I'd like to talk about a role or a workshop." },
];
