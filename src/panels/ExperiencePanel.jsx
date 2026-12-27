import { getExperiences } from "../content/experience";
import { useLanguage } from "../context/LanguageContext";

const ExperiencePanel = () => {
  const { t } = useLanguage();
  return (
    <ol className="space-y-9">
      {getExperiences(t).map((job) => (
        <li key={job.id}>
          <p className="text-sm text-muted">{job.period}</p>
          <h3 className="mt-1 text-lg font-bold leading-snug">{job.role}</h3>
          <p className="text-sm">
            {job.company}, {job.type.toLowerCase()}
          </p>
          {job.highlights.length > 0 ? (
            <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed">
              {job.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 leading-relaxed">{job.skills.join(", ")}</p>
          )}
        </li>
      ))}
    </ol>
  );
};

export default ExperiencePanel;
