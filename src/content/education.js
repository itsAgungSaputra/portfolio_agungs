import logoUNG from "../assets/education/ung.webp";
import logoUB from "../assets/education/ub.webp";
import logoSMK from "../assets/education/smk.webp";

export const getEducations = (t) => [
  {
    id: 1,
    degree: t('education.degrees.bachelor'),
    institution: t('education.institutions.ung'),
    period: "Aug 2021 - Dec 2025",
    gpa: "3.74",
    description: t('education.descriptions.ung'),
    achievements: [t('education.achievements.webDev'), t('education.achievements.database')],
    logo: logoUNG
  },
  {
    id: 2,
    degree: t('education.degrees.exchange'),
    institution: t('education.institutions.ub'),
    period: "Aug 2023 - Dec 2023",
    gpa: "3.69",
    description: t('education.descriptions.ub'),
    achievements: [t('education.achievements.webDev'), t('education.achievements.uiux'), t('education.achievements.bigData'), t('education.achievements.dataScience'), t('education.achievements.humanComputerInteraction'), t('education.achievements.dataVisualization')],
    logo: logoUB
  },
  {
    id: 3,
    degree: t('education.degrees.vocational'),
    institution: t('education.institutions.smk'),
    period: "2018 - 2021",
    description: t('education.descriptions.smk'),
    achievements: [t('education.achievements.programmingBasics'), t('education.achievements.softwareDev')],
    logo: logoSMK
  },
];

export const getCertifications = (t) => [
  {
    id: 1,
    name: t('education.certs.vsga'),
    issuer: "Digitalent Scholarship",
    year: "2021, 2022"
  },
];
