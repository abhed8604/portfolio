import { chapterProps, chapters } from "@/content/chapters";
import chapter from "./chapter.module.css";
import { ContactForm } from "./contact-form";
import styles from "./contact.module.css";
import { Packed } from "./packed";

const TITLE = ["Hiring for data", "or ML? Let’s talk"];

export function Contact() {
  return (
    <section
      {...chapterProps(chapters.contact)}
      aria-labelledby="contact-title"
      className={`${chapter.chapter} ${styles.contact}`}
    >
      <div className={chapter.pin}>
        <div className={`${chapter.panel} ${styles.panel}`} data-panel>
          <Packed id="contact-title" lines={TITLE} />
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
