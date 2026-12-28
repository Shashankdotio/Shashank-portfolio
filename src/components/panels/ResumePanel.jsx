import { profile, resume } from "../../constants/data";

export function ResumePanel() {
  return (
    <div className="resume">
      <p className="lead">You’ve got mail.</p>
      <p>
        One envelope, addressed to you. Inside is {profile.name}’s resume, as a
        one-page PDF.
      </p>
      <div className="actions">
        <a className="button button--primary" href={resume.href} download={resume.fileName}>
          Download Resume
        </a>
        <a className="button" href={resume.href} target="_blank" rel="noopener noreferrer">
          Open in a new tab
        </a>
      </div>
    </div>
  );
}
