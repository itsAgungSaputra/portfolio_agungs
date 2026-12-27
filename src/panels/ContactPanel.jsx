import { EMAIL, isOpenForWork, socialLinks } from "../content/links";
import { useLanguage } from "../context/LanguageContext";
import { useContactForm, useCopyEmail } from "../hooks/useContactForm";

const ContactPanel = () => {
  const { t } = useLanguage();
  const { formData, status, handleChange, handleSubmit } = useContactForm();
  const { isCopied, copyEmail } = useCopyEmail();

  const bindField = (name) => ({
    id: `contact-${name}`,
    name,
    value: formData[name],
    onChange: handleChange,
    required: true,
    className: "field",
  });

  return (
    <>
      {isOpenForWork && <p className="mb-2 font-semibold">{t("hero.openForWork")}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <a href={`mailto:${EMAIL}`} className="min-w-0 break-all py-2 text-lg font-bold underline underline-offset-4">
          {EMAIL}
        </a>
        <button type="button" onClick={copyEmail} className="text-button">
          <span aria-live="polite">{isCopied ? t("contact.copied") : t("room.copyEmail")}</span>
        </button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5">
        {socialLinks.map((social) => (
          <li key={social.id}>
            <a href={social.href} target="_blank" rel="noopener noreferrer" className="inline-block py-3 underline underline-offset-4">
              {social.label}
            </a>
          </li>
        ))}
      </ul>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5 border-t border-line pt-6">
        <div>
          <label htmlFor="contact-name">{t("contact.yourName")}</label>
          <input {...bindField("name")} type="text" autoComplete="name" />
        </div>
        <div>
          <label htmlFor="contact-email">{t("contact.yourEmail")}</label>
          <input {...bindField("email")} type="email" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="contact-message">{t("contact.message")}</label>
          <textarea {...bindField("message")} rows={4} />
        </div>
        <button type="submit" disabled={status === "sending"} className="action-primary disabled:opacity-60">
          {status === "sending" ? t("contact.sending") : t("contact.send")}
        </button>
        <p role="status" className="leading-relaxed">
          {status === "sent" && t("contact.sent")}
          {status === "failed" && t("contact.failed")}
        </p>
      </form>
    </>
  );
};

export default ContactPanel;
