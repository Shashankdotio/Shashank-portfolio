import { useEffect, useLayoutEffect, useRef } from "react";
import { contactData, experienceData, profile, projectsData, recruiterData, resume, skillsData } from "../../constants/data";

const ROLES = [experienceData.latest, experienceData.current, experienceData.featured];
const POINTS = 2; // per role; the Experience chest has the rest
const CONTACTS = ["Email", "LinkedIn", "GitHub"].map((label) => contactData.links.find((l) => l.label === label));
const SECTIONS = [
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["skills", "Skills"],
];

const shortUrl = (href) => href.replace(/^(mailto:|https?:\/\/(www\.)?)/, "");

function External({ href, children, about }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden">
        {about && ` for ${about}`} (opens in a new tab)
      </span>
    </a>
  );
}

function Project({ project }) {
  const { title, desc, tech, demo, link, publication } = project;
  return (
    <li>
      <h4>{title}</h4>
      <p>{desc}</p>
      <p className="rv-tech">{tech.join("\u00a0· ")}</p>
      <p className="rv-links">
        {demo && <External href={demo} about={title}>Live demo</External>}
        {link && <External href={link} about={title}>GitHub</External>}
        {publication && <External href={publication} about={title}>Publication</External>}
      </p>
    </li>
  );
}

/**
 * The portfolio as one plain page, for people with two minutes. A native modal
 * dialog over everything: focus stays inside, and the world underneath holds
 * still. All of its content comes from constants/data.js.
 */
export function RecruiterView({ leaving, onClose }) {
  const dialog = useRef(null);
  const page = useRef(null);

  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    page.current.focus(); // so the arrow keys scroll straight away
    return () => el.close(); // hands focus back to whatever opened it
  }, []);

  // Browsers can close a dialog themselves; keep the address bar in step
  useEffect(() => {
    const el = dialog.current;
    const onCancel = (e) => {
      e.preventDefault();
      onClose();
    };
    el.addEventListener("cancel", onCancel);
    el.addEventListener("close", onClose);
    return () => {
      el.removeEventListener("cancel", onCancel);
      el.removeEventListener("close", onClose);
    };
  }, [onClose]);

  const goTo = (id) => page.current.querySelector(`#rv-${id}`).scrollIntoView({ block: "start" });

  return (
    <dialog ref={dialog} className="rv" data-leaving={leaving ? "" : undefined} aria-label={`Recruiter View: ${profile.name}`}>
      <header className="rv-bar">
        <button type="button" className="rv-back" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M13 8H3M7 4 3 8l4 4" />
          </svg>
          Back to My World
        </button>
        <nav aria-label="On this page">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => goTo(id)}>
              {label}
            </button>
          ))}
        </nav>
        <button type="button" className="rv-close" onClick={onClose} aria-label="Close Recruiter View">
          <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
            <path d="m3.5 3.5 9 9M12.5 3.5l-9 9" />
          </svg>
        </button>
      </header>

      <div ref={page} className="rv-page" tabIndex={-1}>
        <div className="rv-columns">
          <div className="rv-side">
            <section>
              <h2>{profile.name}</h2>
              <p className="rv-headline">{recruiterData.headline}</p>
              <p className="rv-gpa">
                GPA <strong>{recruiterData.gpa}</strong>
              </p>
              <p>{recruiterData.summary}</p>
              <a className="rv-resume" href={resume.href} download={resume.fileName}>
                <svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 2v8M4.5 6.75 8 10.25l3.5-3.5M2.5 13.5h11" />
                </svg>
                Download Resume (PDF)
              </a>
            </section>

            <section>
              <h3>Availability</h3>
              <dl className="rv-facts">
                {recruiterData.availability.map(({ label, value }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section>
              <h3>Contact</h3>
              <dl className="rv-facts">
                {CONTACTS.map(({ label, href }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {href.startsWith("http") ? <External href={href}>{shortUrl(href)}</External> : <a href={href}>{shortUrl(href)}</a>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <div className="rv-main">
            <section id="rv-experience">
              <h3>Experience</h3>
              <ol className="rv-roles">
                {ROLES.map(({ title, org, period, logo, items }) => (
                  <li key={title}>
                    <img src={logo} alt="" width="40" height="40" />
                    <div>
                      <div className="rv-role-head">
                        <h4>{title}</h4>
                        <span>{period}</span>
                      </div>
                      <p>{org}</p>
                      <ul>
                        {items.slice(0, POINTS).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section id="rv-projects">
              <h3>Selected projects</h3>
              <ul className="rv-projects">
                {projectsData.selected.map((p) => (
                  <Project key={p.title} project={p} />
                ))}
              </ul>
              <h3>Additional projects</h3>
              <ul className="rv-projects rv-projects--small">
                {projectsData.small.map((p) => (
                  <Project key={p.title} project={p} />
                ))}
              </ul>
            </section>

            <section id="rv-skills">
              <h3>Technical skills</h3>
              <dl className="rv-skills">
                {skillsData.map(({ title, items }) => (
                  <div key={title}>
                    <dt>{title}</dt>
                    <dd>
                      <ul>
                        {items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      </div>
    </dialog>
  );
}
