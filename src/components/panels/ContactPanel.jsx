import { contactData } from "../../constants/data";

const LINKS = contactData.links.filter((l) => l.label !== "Resume");

export function ContactPanel() {
  return (
    <>
      <div className="contact-intro">
        <img src="/optimized/portrait.webp" alt="Shashank Kamble" width="112" height="112" />
        <p>{contactData.message}</p>
      </div>
      <ul className="contact-links">
        {LINKS.map((link) => (
          <li key={link.label}>
            <a
              href={link.href}
              {...(link.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
            >
              <strong>{link.label}</strong>
              <span>{link.value}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
