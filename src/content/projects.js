import thuImage from "../assets/portfolio/thu.webp";
import geolocationImage from "../assets/portfolio/geolocation.webp";
import simikomImage from "../assets/portfolio/simikom.webp";
import kslImage from "../assets/portfolio/ksl.webp";

const projects = [
  {
    id: "thu",
    name: "Ummul Jannah",
    category: "Full-Stack Web App",
    year: "2024",
    image: thuImage,
    tags: ["React", "TypeScript", "Laravel", "Tailwind CSS", "ShadcnUI", "MySQL"],
    github: "https://github.com/itsAgungSaputra/ummuljannahapp",
    demo: "https://thesisagung.matlhy.my.id/",
  },
  {
    id: "geolocation",
    name: "Geolocation Gorut",
    category: "Geographic Information System",
    year: "2023",
    image: geolocationImage,
    tags: ["Laravel", "Tailwind CSS", "PHP"],
    github: "https://github.com/itsAgungSaputra/geolocation_gorut",
  },
  {
    id: "simikom",
    name: "SIMIKOM",
    category: "Information Management System",
    year: "2023",
    image: simikomImage,
    tags: ["Laravel", "Tailwind CSS", "PHP", "MySQL"],
  },
  {
    id: "ksl",
    name: "KSL UNG",
    category: "Organization Platform",
    year: "2022",
    image: kslImage,
    tags: ["Laravel", "Tailwind CSS", "JavaScript", "PHP"],
    github: "https://github.com/ksl-ung/website-ksl",
  },
];

export const projectImages = Object.fromEntries(projects.map(({ id, image }) => [id, image]));

export const getProjects = (t) =>
  projects.map((project, position) => ({
    ...project,
    index: String(position + 1).padStart(2, "0"),
    ...t(`portfolio.projects.${project.id}`),
  }));
