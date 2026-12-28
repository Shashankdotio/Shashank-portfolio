import { useRef, useState } from "react";
import { certificationsData, skillsData } from "../../constants/data";

export function SkillsPanel() {
  const viewer = useRef(null);
  const [cert, setCert] = useState(certificationsData[0]);

  const view = (next) => {
    setCert(next);
    viewer.current.showModal();
  };

  return (
    <>
      <dl className="skills">
        {skillsData.map((group) => (
          <div key={group.title}>
            <dt>{group.title}</dt>
            <dd>
              <ul>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>

      <h3>Certifications</h3>
      <ul className="certs">
        {certificationsData.map((c) => (
          <li key={c.title}>
            <button type="button" className="cert-thumb" onClick={() => view(c)} aria-label={`View ${c.title} certificate`}>
              <img src={c.thumb} alt="" width="480" height="380" loading="lazy" decoding="async" />
            </button>
            <div>
              <h4>{c.title}</h4>
              <p className="meta">{c.provider}</p>
              <p>{c.description}</p>
              <p className="meta">{c.skills.join(", ")}</p>
            </div>
          </li>
        ))}
      </ul>

      <dialog
        ref={viewer}
        className="cert-viewer"
        aria-label={`${cert.title} certificate`}
        onClick={(e) => {
          e.stopPropagation();
          viewer.current.close();
        }}
      >
        <img src={cert.image} alt={`${cert.title}, ${cert.provider}`} />
        <button type="button">Close certificate</button>
      </dialog>
    </>
  );
}
