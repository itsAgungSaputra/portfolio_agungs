export const getExperiences = (t) => [
  {
    id: 1,
    role: t('experience.roles.computerSpecialist'),
    type: t('experience.types.computerInternship'),
    company: t('experience.companies.kantorBahasa'),
    location: "Gorontalo, Indonesia",
    period: `Sep 2026 - ${t('experience.present')}`,
    description: t('experience.descriptions.kantorBahasa'),
    highlights: [],
    skills: [
      t('experience.skillTags.googleAppsScript'),
      t('experience.skillTags.wordpress'),
      t('experience.skillTags.webDev'),
      t('experience.skillTags.systemsAnalysis'),
      t('experience.skillTags.uiux'),
      t('experience.skillTags.hardwareSupport'),
      t('experience.skillTags.contentManagement'),
      t('experience.skillTags.multimedia'),
      t('experience.skillTags.publicServices')
    ]
  },
  {
    id: 2,
    role: t('experience.roles.codingMentor'),
    type: t('experience.types.partTime'),
    company: t('experience.companies.timedoor'),
    location: "Gorontalo, Indonesia",
    period: "Apr 2025 - Sep 2026",
    description: t('experience.descriptions.timedoor'),
    highlights: [t('experience.achievements.bestTeacher')],
    skills: [t('experience.skillTags.teaching'), t('experience.skillTags.programming'), t('experience.skillTags.webDev')]
  },
  {
    id: 3,
    role: t('experience.roles.frontendDev'),
    type: t('experience.types.internship'),
    company: t('experience.companies.sekawan'),
    location: "Malang, Indonesia",
    period: "Sep 2024 - Dec 2024",
    description: t('experience.descriptions.sekawan'),
    highlights: [
      t('experience.highlights.etiams'),
      t('experience.highlights.twintech'),
      t('experience.highlights.timahSso'),
      t('experience.highlights.teams')
    ],
    skills: [t('experience.skillTags.webDev')]
  },
  {
    id: 4,
    role: t('experience.roles.graphicDesigner'),
    type: t('experience.types.partTime'),
    company: t('experience.companies.sashop'),
    location: "Gorontalo, Indonesia",
    period: "May 2024 - Jun 2024",
    description: t('experience.descriptions.sashop'),
    highlights: [
      t('experience.highlights.sashopContent')
    ],
    skills: [t('experience.skillTags.graphicDesign'), t('experience.skillTags.socialMedia'), t('experience.skillTags.contentCreation')]
  },
  {
    id: 5,
    role: t('experience.roles.frontendDev'),
    type: t('experience.types.freelance'),
    company: t('experience.companies.selfEmployed'),
    location: "Gorontalo, Indonesia",
    period: `Apr 2020 - ${t('experience.present')}`,
    description: t('experience.descriptions.selfEmployed'),
    highlights: [
      t('experience.highlights.smkWebsite'),
      t('experience.highlights.simikom'),
      t('experience.highlights.pkkmb'),
      t('experience.highlights.thesis')
    ],
    skills: [t('experience.skillTags.webDev')]
  },
  {
    id: 6,
    role: t('experience.roles.frontendDev'),
    type: t('experience.types.internship'),
    company: t('experience.companies.smartData'),
    location: "Gorontalo, Indonesia",
    period: "Jan 2020 - Mar 2020",
    description: t('experience.descriptions.smartData'),
    highlights: [
      t('experience.highlights.gorutWebsite')
    ],
    skills: [t('experience.skillTags.webDev')]
  },
];
