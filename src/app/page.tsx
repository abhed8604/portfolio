import { About } from "@/components/about";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { ProjectChapter } from "@/components/project-chapter";
import { Stage } from "@/components/stage";
import { projects } from "@/content/projects";
import { site } from "@/content/site";

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  description: site.description,
  url: site.url,
  email: `mailto:${site.email}`,
  sameAs: [site.linkedin, site.github],
  affiliation: { "@type": "CollegeOrUniversity", name: "Birla Institute of Technology, Mesra" },
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      <Stage />
      <Header />
      <main id="content">
        <Hero />
        {projects.map((project) => (
          <ProjectChapter key={project.chapter} project={project} />
        ))}
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
