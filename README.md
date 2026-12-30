# Abhed Srivastava — Portfolio

An interactive portfolio where a single set of **2,500 3D blocks** continuously reassembles itself into a distinct scene for each project as you scroll. Built with **Next.js 16**, **React 19**, **TypeScript**, and **Three.js**. The contact form sends email through [Resend](https://resend.com).

## Featured Projects

| Chapter | Project | Highlights | Tech |
| --- | --- | --- | --- |
| **Land valuation** | Bihar Plot Valuation App (Madhav Constech) | 221 listings scraped → 129 comparable plots, ₹1,500/sq ft median, 7 micro-pockets | Python, SQLite, Gemini API, Pydantic, FastAPI, HTMX |
| **Data warehouse** | [SQL Data Warehouse](https://github.com/abhed8604/sql-data-warehouse-project) | Medallion architecture (Bronze/Silver/Gold), 116K+ CRM & ERP rows, 19 quality checks | PostgreSQL, PL/pgSQL, dimensional modelling |
| **AI agents** | [Multi-Agent BA System](https://github.com/abhed8604/Multi-Agent-BA-System) | 4 specialist agents (SQL, RAG/FAISS, Web/Tavily, General) orchestrated by a supervisor | LangGraph, Groq Llama 3.3 70B, FAISS, Pydantic, Streamlit |
| **Customer churn** | [Churn Statistical Analysis](https://github.com/abhed8604/churn-statistical-analysis) | 7,032 records analyzed, Random Forest 0.837 AUC, 74.9% recall, 2,189 high-risk accounts | Python, SciPy, statsmodels, scikit-learn, XGBoost |

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Language:** TypeScript (strict mode)
- **3D Engine:** Three.js (scroll-driven instanced block morphing)
- **Styling:** CSS Modules with automatic ink/white contrast switching per chapter ground
- **Email:** Resend API with server-side validation and rate limiting
- **Testing:** Vitest & ESLint 10

## Getting Started

Requires **Node.js 20.9+**.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables & Contact Form

1. Sign up at [resend.com](https://resend.com) **with the address that should receive messages**.
2. Create an API key at [resend.com/api-keys](https://resend.com/api-keys) ("Sending access" is sufficient).
3. Copy `.env.example` to `.env.local` and fill in the values:

| Variable | Required | Description |
| --- | --- | --- |
| `RESEND_API_KEY` | For sending | Resend API key |
| `CONTACT_TO_EMAIL` | For sending | Inbox that receives contact form submissions |
| `CONTACT_FROM_EMAIL` | Optional | Defaults to `Portfolio <onboarding@resend.dev>` until a custom domain is verified |
| `NEXT_PUBLIC_SITE_URL` | Optional | Public site URL used for link previews and sitemap (auto-detected on Vercel) |

4. Restart `npm run dev`.

Without a `RESEND_API_KEY`, the form gracefully informs visitors and provides a `mailto:` fallback pre-filled with their message.

> **Note:** Until you [verify a domain](https://resend.com/domains) on Resend, it only delivers to your own account address.

### Contact Form Safeguards

- Validated on both the client and the server.
- Rate limited to 5 messages per visitor every 10 minutes (in-memory per server instance; use Vercel Firewall for stricter limits).
- Honeypot field catches simple bots and cross-origin submissions are rejected.
- Duplicate messages sent within 24 hours are delivered once.

## Deployment

Ready to deploy on **Vercel**:

1. Import this repository in Vercel.
2. Add `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and optionally `CONTACT_FROM_EMAIL` under **Settings → Environment Variables**.
3. Deploy (or redeploy after adding variables).

## Customizing Content

| To change | Edit |
| --- | --- |
| Name, email, social links | `src/content/site.ts` |
| Project copy, metrics, and scroll steps | `src/content/projects.ts` |
| About, experience, and skills | `src/content/about.ts` |
| Section order and background colors | `src/content/chapters.ts` |
| Resume PDF | `public/abhed-srivastava-resume.pdf` |
| 3D block formations | `src/stage/scenes/` |

Headlines are defined as arrays of lines; each line scales to share the same width so any wording packs into a solid block. Text automatically flips between dark ink and white to stay readable against each chapter's background color.

## Project Structure

```text
src/
  app/            Pages, metadata, icons, sitemap, robots, and /api/contact route
  components/     Page sections and UI modules (each paired with a CSS module)
  content/        All copy, metrics, chapter order, and site config
  lib/contact/    Validation, rate limiting, and Resend email delivery
  stage/          Scroll-driven Three.js block engine
    scenes/       One module per chapter/project scene (mess, land, warehouse, agents, churn, gears, mailbox, delhi)
    engine.ts     Renders and animates the 2,500 blocks
    timeline.ts   Maps scroll position to scene, step, and background color
    stage-state.ts  Bridge between DOM chapters and the 3D stage
tests/            Contact form unit tests (Vitest)
public/           Static assets (resume PDF)
archive/          Original single-file demo
```

## Scripts & Verification

```bash
npm run typecheck   # Generate Next.js route types and run tsc --noEmit
npm run lint        # Run ESLint
npm test            # Run Vitest unit tests
npm run build       # Create a production build
npm start           # Serve the production build
```

## Contact

- **GitHub:** [github.com/abhed8604](https://github.com/abhed8604)
- **LinkedIn:** [linkedin.com/in/abhedsrivastava](https://linkedin.com/in/abhedsrivastava)
- **Email:** abhed8604@gmail.com
