const SHARED_SECTIONS = ["portfolio", "cv", "experience", "skills", "education", "contact"];

const buildLink = (view) => {
  const { hash } = window.location;
  const section = hash.slice(1).split("/")[0];
  return `${view === "web" ? "?view=web" : "./"}${SHARED_SECTIONS.includes(section) ? hash : ""}`;
};

/** Leads to the other version of this site ("web" or "room"), opened at the same section. */
const VersionLink = ({ view, className, children }) => {
  // The address can change without a render, so it is read again right before leaving.
  const refresh = (event) => {
    event.currentTarget.href = buildLink(view);
  };
  return (
    <a href={buildLink(view)} onPointerDown={refresh} onClick={refresh} className={className}>
      {children}
    </a>
  );
};

export default VersionLink;
