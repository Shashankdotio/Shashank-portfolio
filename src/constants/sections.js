// Every destination in the portfolio: which object in the world opens it,
// which icon represents it, and the order it appears in the hotbar.
export const SECTIONS = [
  { id: "about", label: "About", object: "chest", icon: "book" },
  { id: "skills", label: "Skills", object: "chest", icon: "pickaxe" },
  { id: "experience", label: "Experience", object: "chest", icon: "bottle" },
  { id: "projects", label: "Projects", object: "chest", icon: "map" },
  { id: "resume", label: "Resume", object: "mailbox", icon: "envelope" },
  { id: "contact", label: "Contact", object: "sign", icon: "sign" },
];

/** The plain, all-in-one page. Lives at /#recruiter, outside the 3D world. */
export const RECRUITER = "recruiter";

export const isSection = (id) => SECTIONS.some((s) => s.id === id);
