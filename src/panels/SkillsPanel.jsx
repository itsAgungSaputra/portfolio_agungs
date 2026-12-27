import { getSkillGroups } from "../content/skills";
import { useLanguage } from "../context/LanguageContext";

const SkillsPanel = () => {
  const { t } = useLanguage();
  return (
    <div className="space-y-8">
      {getSkillGroups(t).map((group) => (
        <section key={group.id}>
          <h3 className="text-sm text-muted">{group.title}</h3>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xl font-bold leading-snug">
            {group.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted leading-relaxed">{group.description}</p>
        </section>
      ))}
    </div>
  );
};

export default SkillsPanel;
