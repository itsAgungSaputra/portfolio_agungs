import SpotifyNow from "../components/SpotifyNow";
import { spotifyProfileUrl } from "../content/links";
import { useLanguage } from "../context/LanguageContext";

const MusicPanel = () => {
  const { t } = useLanguage();
  return (
    <>
      <p className="leading-relaxed">{t("room.musicHint")}</p>
      <div className="mt-6 text-muted">
        <SpotifyNow />
      </div>
      <a href={spotifyProfileUrl} target="_blank" rel="noopener noreferrer" className="action-secondary mt-6">
        {t("room.openSpotify")}
      </a>
    </>
  );
};

export default MusicPanel;
