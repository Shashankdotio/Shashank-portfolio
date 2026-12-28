import { useState } from "react";
import { experienceData } from "../../constants/data";
import { MoreButton, Reveal } from "../ui/Reveal";

const { latest, current, featured, secondary } = experienceData;

const Bullets = ({ items }) => (
  <ul className="bullets">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

/** A role: its first point always shows, the rest wait for "View more". */
function Role({ role, open }) {
  const [first, ...rest] = role.items;
  return (
    <li className="entry">
      <div className="entry-head">
        {role.logo && <img src={role.logo} alt="" width="52" height="52" />}
        <div>
          <h4>{role.title}</h4>
          <p>{role.org}</p>
          <p className="meta">{role.period}</p>
        </div>
      </div>
      <Bullets items={[first]} />
      {rest.length > 0 && (
        <Reveal open={open}>
          <Bullets items={rest} />
        </Reveal>
      )}
    </li>
  );
}

export function ExperiencePanel() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <section>
        <h3>Research and client work</h3>
        <ol className="entries">
          {[latest, current, featured].map((role) => (
            <Role key={role.title} role={role} open={open} />
          ))}
        </ol>
      </section>
      <Reveal id="more-experience" open={open}>
        <section>
          <h3>Internships and simulations</h3>
          <ol className="entries">
            {secondary.map((role) => (
              <Role key={role.title} role={role} open={open} />
            ))}
          </ol>
        </section>
      </Reveal>
      <MoreButton open={open} onToggle={setOpen} more="View more" less="View less" controls="more-experience" />
    </>
  );
}
