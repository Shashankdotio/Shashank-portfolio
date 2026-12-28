import { AboutPanel } from "./AboutPanel";
import { ContactPanel } from "./ContactPanel";
import { ExperiencePanel } from "./ExperiencePanel";
import { ProjectsPanel } from "./ProjectsPanel";
import { ResumePanel } from "./ResumePanel";
import { SkillsPanel } from "./SkillsPanel";

/** Section id -> panel heading, content, and optional visual variant. */
export const PANELS = {
  about: { title: "About me", Content: AboutPanel },
  skills: { title: "My toolkit", Content: SkillsPanel },
  experience: { title: "Work journey", Content: ExperiencePanel },
  projects: { title: "Things I’ve built", Content: ProjectsPanel },
  resume: { title: "Resume", Content: ResumePanel, variant: "note" },
  contact: { title: "Let’s talk", Content: ContactPanel, variant: "board" },
};
