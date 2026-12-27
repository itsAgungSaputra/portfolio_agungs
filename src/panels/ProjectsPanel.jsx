import { getProjects } from "../content/projects";
import { useLanguage } from "../context/LanguageContext";

const ProjectDetail = ({ project, onBack }) => {
  const { t } = useLanguage();
  return (
    <article>
      <button type="button" onClick={onBack} className="text-button -ml-2 mb-4">
        {t("room.allProjects")}
      </button>
      <h3 className="text-xl font-bold leading-snug text-balance">{project.title}</h3>
      <p className="mt-1 text-sm text-muted">
        {project.category}, {project.year}
      </p>
      <p className="mt-5 leading-relaxed">{project.fullDescription}</p>
      {(project.demo || project.github) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {project.demo && (
            <a href={project.demo} target="_blank" rel="noopener noreferrer" className="action-primary">
              {t("portfolio.viewDemo")}
            </a>
          )}
          {project.github && (
            <a href={project.github} target="_blank" rel="noopener noreferrer" className="action-secondary">
              {t("portfolio.viewCode")}
            </a>
          )}
        </div>
      )}
      <h4 className="mt-8 font-bold">{t("portfolio.features")}</h4>
      <ul className="mt-3 space-y-2 list-disc pl-5 leading-relaxed">
        {project.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      <h4 className="mt-8 font-bold">{t("portfolio.technologies")}</h4>
      <p className="mt-2 leading-relaxed">{project.tags.join(", ")}</p>
    </article>
  );
};

const ProjectsPanel = ({ itemId, onOpenItem, onBackToList, onPreview }) => {
  const { t } = useLanguage();
  const projects = getProjects(t);
  const selected = projects.find(({ id }) => id === itemId);

  if (selected) return <ProjectDetail project={selected} onBack={onBackToList} />;

  return (
    <>
      <p className="text-muted leading-relaxed">{t("room.projectsHint")}</p>
      <ul className="mt-5 border-t border-line">
        {projects.map((project) => (
          <li key={project.id} className="border-b border-line">
            <button
              type="button"
              className="row-button"
              onClick={() => onOpenItem(project.id)}
              onPointerEnter={() => onPreview(project.id)}
              onFocus={() => onPreview(project.id)}
            >
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-lg font-bold leading-snug">{project.title}</span>
                <span className="text-sm text-muted">{project.year}</span>
              </span>
              <span className="mt-1 block text-sm text-muted leading-relaxed">{project.description}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
};

export default ProjectsPanel;
