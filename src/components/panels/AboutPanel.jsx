import { educationData, profile } from "../../constants/data";
import { PolaroidStack } from "../common/PolaroidStack";
import { PanelLink } from "../ui/Panel";

export function AboutPanel() {
  return (
    <>
      <div className="about-intro">
        <PolaroidStack />
        <div>
          <p className="lead">{profile.motto}</p>
          {profile.intro.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </div>

      <h3>Education</h3>
      <ol className="entries">
        {educationData.map((edu) => (
          <li key={edu.title} className="entry">
            <h4>{edu.title}</h4>
            <p>{edu.school}</p>
            {edu.focus && <p>{edu.focus}</p>}
            <p className="meta">{edu.period}</p>
            <details>
              <summary>Read the story</summary>
              <img src={edu.image} alt={edu.school} loading="lazy" decoding="async" />
              <p>{edu.memory}</p>
              <PanelLink href={edu.link}>Visit school site</PanelLink>
            </details>
          </li>
        ))}
      </ol>
    </>
  );
}
