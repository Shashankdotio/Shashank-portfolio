import { useState } from "react";
import { projectsData } from "../../constants/data";
import { spriteUrl } from "../../lib/sprites";
import { PanelLink } from "../ui/Panel";
import { MoreButton, Reveal } from "../ui/Reveal";

/**
 * One project. Its first link covers the whole card, so clicking anywhere
 * opens it; any other links sit on top and still work on their own.
 */
function ProjectCard({ project, compact }) {
  const { title, desc, tech, skills, demo, link, publication, icon } = project;
  return (
    <li className={compact ? "project project--small" : "project"}>
      <span className="project-icon">
        <img src={spriteUrl(icon)} alt="" width="48" height="48" />
      </span>
      <div>
        <h4>{title}</h4>
        <p>{desc}</p>
        <ul className="tags" aria-label="Technologies">
          {tech.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        {skills && <p className="meta">{skills.join(", ")}</p>}
        <p className="links">
          {demo && <PanelLink href={demo}>Live demo</PanelLink>}
          {link && <PanelLink href={link}>GitHub</PanelLink>}
          {publication && <PanelLink href={publication}>Read publication</PanelLink>}
        </p>
      </div>
    </li>
  );
}

export function ProjectsPanel() {
  const [open, setOpen] = useState(false);
  const { selected, small, more } = projectsData;
  return (
    <>
      <h3>Selected projects</h3>
      <ul className="projects">
        {selected.map((p) => (
          <ProjectCard key={p.title} project={p} />
        ))}
      </ul>

      <h3>Something cool I’ve made</h3>
      <ul className="projects projects--small">
        {small.map((p) => (
          <ProjectCard key={p.title} project={p} compact />
        ))}
      </ul>

      <Reveal id="more-projects" open={open}>
        <h3>More projects</h3>
        <ul className="projects projects--small">
          {more.map((p) => (
            <ProjectCard key={p.title} project={p} compact />
          ))}
        </ul>
      </Reveal>
      <MoreButton open={open} onToggle={setOpen} more="View more projects" less="View fewer projects" controls="more-projects" />

      <p className="links projects-all">
        <PanelLink href="https://github.com/Shashankdotio">View more projects on GitHub</PanelLink>
      </p>
    </>
  );
}
