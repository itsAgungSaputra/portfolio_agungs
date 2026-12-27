export const EMAIL = "agungsaputraofficial@gmail.com";

// Shows "open for work" in both versions. Set it to false once that stops being true.
export const isOpenForWork = true;

export const socialLinks = [
  { id: "github", label: "GitHub", handle: "itsAgungSaputra", href: "https://github.com/itsAgungSaputra" },
  { id: "linkedin", label: "LinkedIn", handle: "agungsaputra14", href: "https://www.linkedin.com/in/agungsaputra14/" },
  { id: "instagram", label: "Instagram", handle: "agung_saputra____", href: "https://www.instagram.com/agung_saputra____" },
  { id: "behance", label: "Behance", handle: "itsagungsaputra", href: "https://www.behance.net/itsagungsaputra" },
];

export const cvVersions = [
  {
    code: "EN",
    lang: "English",
    file: "/CV_Mohamad Agung Saputra_English_Ver.pdf",
    downloadName: "CV_Mohamad Agung Saputra_EngVer.pdf",
  },
  {
    code: "ID",
    lang: "Indonesia",
    file: "/CV_Mohamad Agung Saputra_Indo_Ver.pdf",
    downloadName: "CV_Mohamad Agung Saputra_IndoVer.pdf",
  },
];

const SPOTIFY_WIDGET = "https://spotify-github-profile.kittinanx.com/api/view?uid=agung_saputra14";

export const spotifyProfileUrl = `${SPOTIFY_WIDGET}&redirect=true`;

export const getSpotifyWidgetUrl = (isDark) =>
  `${SPOTIFY_WIDGET}&cover_image=true&theme=spotify-embed&show_offline=false&background_color=121212&interchange=false&profanity=false&bar_color=53b14f&bar_color_cover=false&mode=${isDark ? "dark" : "light"}`;
