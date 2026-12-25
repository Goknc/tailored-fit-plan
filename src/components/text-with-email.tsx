import { CONTACT_EMAIL } from "@/lib/site";

/** Metindeki iletişim adresini tıklanabilir e-posta bağlantısına çevirir */
export function TextWithEmail({ text }: { text: string }) {
  const [before, ...rest] = text.split(CONTACT_EMAIL);
  if (rest.length === 0) return text;
  return (
    <>
      {before}
      <a href={`mailto:${CONTACT_EMAIL}`} className="break-words underline">
        {CONTACT_EMAIL}
      </a>
      {rest.join(CONTACT_EMAIL)}
    </>
  );
}
