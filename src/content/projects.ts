import type { ChapterId, Step } from "./chapters";

/** One step of a project. Scrolling to it lights up the matching blocks. */
export interface ProjectPart extends Step {
  label: string;
  text: string;
  /** A question a user of the project might ask, shown above the text. */
  example?: string;
}

export interface Project {
  chapter: ChapterId;
  /** One entry per line. Each line is stretched to the same width, so keep them within about 3x of each other. */
  title: string[];
  summary: string;
  parts: ProjectPart[];
  facts: { value: string; label: string }[];
  tools: string;
  date: string;
  repository?: { label: string; url: string };
}

export const projects: Project[] = [
  {
    chapter: "work",
    title: ["What is a plot", "of land in Bihar", "worth?"],
    summary:
      "At Madhav Constech I scraped plot listings from 99acres and RealEstateIndia, used Gemini to pull clean fields out of the raw text, and removed the repeats. The result is a valuation app that also works out Bihar stamp duty.",
    parts: [
      {
        label: "Scrape",
        text: "A Python pipeline collected 221 plot listings from two property sites into SQLite. It can run again and again without storing the same listing twice.",
        scene: "land-raw",
        highlight: ["listings"],
      },
      {
        label: "Extract",
        text: "Gemini read the listings in batches, with Pydantic checking every answer and failed calls retried. That sorted the plots into 7 micro-pockets and put 5 regional land units on one scale.",
        scene: "land-plots",
        highlight: ["pockets"],
      },
      {
        label: "Dedupe",
        text: "Price guardrails and deduplication cut 221 rows down to 129 plots that can fairly be compared, with a median of ₹1,500 per sq ft.",
        scene: "land-plots",
        highlight: ["plots"],
      },
      {
        label: "Value",
        text: "A FastAPI and HTMX app prices a parcel against those plots and adds the Bihar stamp duty. I shipped it and pitched it during the internship.",
        scene: "land-plots",
      },
    ],
    facts: [
      { value: "₹1,500", label: "median price per sq ft" },
      { value: "129", label: "comparable plots from 221 listings" },
      { value: "7", label: "micro-pockets classified" },
    ],
    tools: "Python, SQLite, Gemini API, Pydantic, FastAPI, HTMX",
    date: "Internship, May to July 2026",
  },
  {
    chapter: "warehouse",
    title: ["Six CSV files", "became one", "warehouse"],
    summary:
      "Customer and sales records arrive raw, get cleaned and matched in the middle layer, and come out as a star schema that is ready to query. Stored procedures handle loading, deduplication and repair.",
    parts: [
      {
        label: "Bronze",
        text: "Three CRM files and three ERP files are copied in exactly as they arrive. Every load is a full refresh, and each table logs how long it took.",
        scene: "warehouse-layers",
        highlight: ["bronze"],
      },
      {
        label: "Silver",
        text: "Duplicates go, codes for gender, country and product line are standardised, impossible dates are fixed, and sales are recalculated wherever quantity and price disagree.",
        scene: "warehouse-layers",
        highlight: ["silver"],
      },
      {
        label: "Gold",
        text: "One sales table joins to customers and products, ready for reporting. The quality checks confirm that every sale points to a real customer and a real product.",
        scene: "warehouse-layers",
        highlight: ["gold"],
      },
    ],
    facts: [
      { value: "116K+", label: "CRM and ERP rows loaded" },
      { value: "19", label: "SQL quality checks" },
      { value: "3", label: "layers, from raw to ready" },
    ],
    tools: "PostgreSQL, PL/pgSQL, dimensional modelling",
    date: "August 2026",
    repository: {
      label: "View the SQL on GitHub",
      url: "https://github.com/abhed8604/sql-data-warehouse-project",
    },
  },
  {
    chapter: "agents",
    title: ["A business", "analyst made", "of AI agents"],
    summary:
      "Ask a question in plain English. A supervisor sends it to the right specialist: one writes SQL, one reads documents, one searches the web and one answers with the language model alone.",
    parts: [
      {
        label: "SQL",
        example: "Which genre brought in the most revenue?",
        text: "Writes a query for the sales database. Only a single SELECT is allowed through, and if it fails the error goes back to the model for up to three tries.",
        scene: "agents-team",
        highlight: ["supervisor", "sql", "sql-link"],
      },
      {
        label: "Documents",
        example: "What is our customer return policy?",
        text: "Searches nine company PDFs with FAISS. If the answer isn’t in what it finds, it says so instead of making one up.",
        scene: "agents-team",
        highlight: ["supervisor", "documents", "documents-link"],
      },
      {
        label: "Web",
        example: "What are the latest trends in music streaming?",
        text: "Looks it up with Tavily and sums up the top three results.",
        scene: "agents-team",
        highlight: ["supervisor", "web", "web-link"],
      },
      {
        label: "General",
        example: "What’s the difference between a primary key and a foreign key?",
        text: "Needs no lookup, so Llama 3.3 70B answers it directly.",
        scene: "agents-team",
        highlight: ["supervisor", "general", "general-link"],
      },
    ],
    facts: [
      { value: "4", label: "specialist agents" },
      { value: "11", label: "database tables it can query" },
      { value: "9", label: "PDFs it draws on" },
    ],
    tools: "LangGraph, Groq Llama 3.3 70B, FAISS, Pydantic, Streamlit",
    date: "July 2026",
    repository: {
      label: "View the code on GitHub",
      url: "https://github.com/abhed8604/Multi-Agent-BA-System",
    },
  },
  {
    chapter: "churn",
    title: ["Who is about", "to cancel?"],
    summary:
      "I tested 7,032 telecom customer records to find what goes with leaving, then built a model and a simple five-factor score that point to the accounts most at risk. Red blocks are customers who left.",
    parts: [
      {
        label: "Contract",
        text: "Each slab is 1,000 blocks. On monthly contracts 42.7% of customers left. On two-year contracts it was 2.8%, even though those customers pay less on average.",
        scene: "churn-contracts",
      },
      {
        label: "Model",
        text: "I compared logistic regression, Random Forest and XGBoost on 35 features. Random Forest scored best on AUC and catches 74.9% of leavers, shown here as the lit blocks.",
        scene: "churn-contracts",
        highlight: ["caught"],
      },
      {
        label: "Risk factors",
        text: "Left to right: customers with none, one, two, up to all five risk factors, such as paying by electronic check or having no tech support. Churn climbs from 2.0% to 65.8%.",
        scene: "churn-risk",
      },
    ],
    facts: [
      { value: "2,189", label: "high-risk accounts found" },
      { value: "0.837", label: "AUC, best of three models" },
      { value: "74.9%", label: "of leavers caught" },
    ],
    tools: "Python, SciPy, statsmodels, scikit-learn, XGBoost",
    date: "June 2026",
    repository: {
      label: "View the notebooks on GitHub",
      url: "https://github.com/abhed8604/churn-statistical-analysis",
    },
  },
];
