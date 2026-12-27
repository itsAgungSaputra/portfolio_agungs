import { useState } from "react";
import { getSpotifyWidgetUrl } from "../content/links";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../hooks/useTheme";

/** The picture of what Agung is playing, drawn by an outside service that is sometimes slow or down. */
const SpotifyNow = () => {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const [status, setStatus] = useState("loading");

  if (status === "failed") return <p>{t("room.musicFailed")}</p>;
  return (
    <>
      {status === "loading" && <p>{t("room.musicLoading")}</p>}
      <img
        src={getSpotifyWidgetUrl(isDark)}
        alt={t("room.musicAlt")}
        loading="lazy"
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("failed")}
        className={`w-full max-w-md rounded ${status === "ready" ? "" : "sr-only"}`}
      />
    </>
  );
};

export default SpotifyNow;
