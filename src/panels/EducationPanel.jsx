import portrait from "../assets/portrait-close.webp";
import { getCertifications, getEducations } from "../content/education";
import { useLanguage } from "../context/LanguageContext";

const EducationPanel = () => {
  const { t } = useLanguage();
  return (
    <>
      <div className="flex flex-col gap-5 sm:flex-row">
        <img
          src={portrait}
          alt={t("room.portraitAlt")}
          width="480"
          height="480"
          className="h-36 w-36 shrink-0 rounded"
        />
        <p className="leading-relaxed">{t("hero.bio")}</p>
      </div>
      <ul className="mt-8 space-y-7 border-t border-line pt-7">
        {getEducations(t).map((education) => (
          <li key={education.id} className="flex gap-4">
            <img src={education.logo} alt="" className="h-12 w-12 shrink-0 rounded bg-white object-contain p-1" />
            <div>
              <h3 className="font-bold leading-snug">{education.institution}</h3>
              <p className="text-sm">{education.degree}</p>
              <p className="mt-0.5 text-sm text-muted">
                {education.period}
                {education.gpa && `, ${t("room.gpa")} ${education.gpa}`}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <h3 className="mt-8 font-bold">{t("education.certifications")}</h3>
      {getCertifications(t).map((certificate) => (
        <p key={certificate.id} className="mt-2 leading-relaxed">
          {certificate.name}
          <span className="block text-sm text-muted">
            {certificate.issuer}, {certificate.year}
          </span>
        </p>
      ))}
    </>
  );
};

export default EducationPanel;
