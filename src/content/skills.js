const skillGroups = [
  { id: "frontend", skills: ["HTML5", "CSS3", "TypeScript", "JavaScript", "React", "Next.js", "Tailwind"] },
  { id: "backend", skills: ["PHP", "Laravel"] },
  { id: "tools", skills: ["Git", "Figma", "Postman"] },
];

export const getSkillGroups = (t) =>
  skillGroups.map((group) => ({
    ...group,
    title: t(`skills.${group.id}`),
    description: t(`skills.${group.id}Desc`),
  }));
