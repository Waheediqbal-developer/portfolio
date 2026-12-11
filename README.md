# waheed-iqbal.vercel.app

Personal portfolio of **Waheed Iqbal**, Applied AI Engineer (LLMs, agents and computer vision).

- Next.js (App Router), Tailwind CSS v4, Framer Motion
- Hero portrait with an animated detection overlay (bounding box, label, facial landmarks)
- Project case studies (problem, what I built, measured result) with category filters
- Live GitHub activity (public API, with a fallback when the calendar service is unavailable)
- "Ask about me" chat, proxied to my [Ask Waheed](https://github.com/Waheediqbal-developer/ask-waheed) RAG service

```bash
npm install
npm run dev
```

All content lives in `data/content.ts`.
