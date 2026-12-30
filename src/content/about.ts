import type { ChapterId } from "./chapters";

export const about = {
  title: ["I study mechanical", "engineering and", "work in data"],
  intro:
    "I’m in the B.Tech programme at BIT Mesra, class of 2027, with a CGPA of 8.0.",
};

export const experience = [
  {
    date: "May to July 2026",
    title: "Data analyst intern, Madhav Constech",
    text: "Patna. Built, shipped and pitched the land valuation app.",
  },
  {
    date: "February 2025",
    title: "Core team, Bitotsav events",
    text: "BIT Mesra. Directed more than 10 volunteers across 20+ events, and wrote a Python script to catch schedule clashes.",
  },
  {
    date: "September 2024",
    title: "Joint winner, B-Plan Competition",
    text: "BIT Mesra. Pitched a portable external GPU enclosure and won ₹10,000.",
  },
  {
    date: "2023 to 2027",
    title: "B.Tech, Mechanical Engineering",
    text: "Birla Institute of Technology, Mesra.",
  },
];

/** Each skill group links to the projects that used it. */
export const skills: { name: string; items: string; usedIn: ChapterId[] }[] = [
  {
    name: "AI and language models",
    items: "RAG, LangGraph, LangChain, text-to-SQL, FAISS, Pydantic",
    usedIn: ["agents", "work"],
  },
  {
    name: "Machine learning",
    items: "scikit-learn, XGBoost, feature engineering, NLP",
    usedIn: ["churn"],
  },
  {
    name: "Analytics",
    items: "Power BI, Excel, Power Query, hypothesis testing, Seaborn",
    usedIn: ["churn"],
  },
  {
    name: "Databases",
    items: "PostgreSQL, SQL Server, SQLite, ETL, data warehousing",
    usedIn: ["warehouse", "agents", "work"],
  },
  {
    name: "Programming",
    items: "Python, Pandas, NumPy, FastAPI, Streamlit, HTMX, Docker, Git",
    usedIn: ["work", "agents", "churn"],
  },
];
