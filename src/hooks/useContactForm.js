import { useState } from "react";
import { EMAIL } from "../content/links";

const WEB3FORMS_ACCESS_KEY = "f24f9b95-3c52-4c50-a5eb-817f0cf18c61";
const EMPTY_FORM = { name: "", email: "", message: "" };

export const useContactForm = () => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [status, setStatus] = useState("idle");

  const handleChange = ({ target }) => {
    setFormData((current) => ({ ...current, [target.name]: target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("sending");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          ...formData,
          subject: `New Contact Form Message from ${formData.name}`,
          from_name: "Portfolio Contact Form",
        }),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.message || "Failed to send message");

      setFormData(EMPTY_FORM);
      setStatus("sent");
    } catch (error) {
      console.error("Form submission error:", error);
      setStatus("failed");
    }
  };

  return { formData, status, handleChange, handleSubmit, resetStatus: () => setStatus("idle") };
};

export const useCopyEmail = () => {
  const [isCopied, setIsCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy email:", error);
    }
  };

  return { isCopied, copyEmail };
};
