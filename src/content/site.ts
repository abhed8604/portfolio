const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "Abhed Srivastava",
  role: "Data analyst and ML engineer",
  description:
    "Abhed Srivastava builds data warehouses, predictive models and AI tools. Mechanical engineering student at BIT Mesra, class of 2027.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (vercelHost ? `https://${vercelHost}` : "http://localhost:3000"),
  email: "abhed8604@gmail.com",
  resume: "/abhed-srivastava-resume.pdf",
  linkedin: "https://linkedin.com/in/abhedsrivastava",
  github: "https://github.com/abhed8604",
} as const;
