import { getCertifications, getEducations } from "../content/education";
import { getSkillGroups } from "../content/skills";
import { useLanguage } from "../context/LanguageContext";
import KineticLine from "./KineticLine";

const Studies = () => {
  const { t } = useLanguage();
  return (
    <>
      <section id="education" className="studies">
        <h2 className="web-heading">{t("education.title")}</h2>
        <ul className="studies-list">
          {getEducations(t).map((school) => (
            <li key={school.id}>
              <h3>{school.institution}</h3>
              <p>{school.degree}</p>
              <p className="studies-when">
                {school.period}
                {school.gpa && `, ${t("room.gpa")} ${school.gpa}`}
              </p>
            </li>
          ))}
          {getCertifications(t).map((certificate) => (
            <li key={certificate.name}>
              <h3>{certificate.name}</h3>
              <p>{certificate.issuer}</p>
              <p className="studies-when">{certificate.year}</p>
            </li>
          ))}
        </ul>
      </section>
      <section id="skills" className="skills">
        <h2 className="sr-only">{t("skills.title")}</h2>
        {getSkillGroups(t).map((group) => (
          <div key={group.id} className="skills-group">
            <h3>{group.title}</h3>
            <ul>
              {group.skills.map((skill) => (
                <li key={skill}>
                  <span className="sr-only">{skill}</span>
                  <KineticLine text={skill} keepsSize />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
};

export default Studies;
