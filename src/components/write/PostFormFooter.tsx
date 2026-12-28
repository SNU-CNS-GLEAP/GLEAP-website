"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";

type Props = {
  initialPhoto?: string;
  submitLabel: string;
};

export function PostFormFooter({ initialPhoto = "", submitLabel }: Props) {
  const t = useTranslations("AdminArea");
  const { pending } = useFormStatus();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(initialPhoto);
  const [uploading, setUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);
  const disabled = pending || uploading;

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || disabled) return;

    setUploading(true);
    setUploadFailed(false);
    try {
      const formData = new FormData();
      formData.set("file", file);
      const response = await fetch("/api/write/upload", { method: "POST", body: formData });
      if (!response.ok) throw new Error("Photo upload failed");
      const { url } = await response.json();
      if (typeof url !== "string" || !url) throw new Error("Missing photo URL");
      setPhoto(url);
    } catch {
      setUploadFailed(true);
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm font-medium">{t("photo")}</legend>
        <p id="post-photo-hint" className="text-xs leading-5 text-muted">{t("photoHint")}</p>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={t("photoPreview")} className="h-auto max-h-48 max-w-full rounded border border-border" />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={uploadPhoto} />
          <button
            type="button"
            className="form-button-secondary"
            aria-describedby="post-photo-hint"
            disabled={disabled}
            onClick={() => fileInput.current?.click()}
          >
            {t(photo ? "photoReplace" : "photoChoose")}
          </button>
          {photo && (
            <button
              type="button"
              className="form-button-secondary"
              disabled={disabled}
              onClick={() => {
                setPhoto("");
                setUploadFailed(false);
              }}
            >
              {t("photoRemove")}
            </button>
          )}
          {uploading && <span role="status" className="text-sm text-muted">{t("photoUploading")}</span>}
        </div>
        {uploadFailed && <p role="alert" className="text-sm text-red-700">{t("photoUploadFailed")}</p>}
        {photo !== initialPhoto && <input type="hidden" name="photo" value={photo} />}
      </fieldset>
      <button type="submit" disabled={disabled} className="form-button-primary w-fit">
        {submitLabel}
      </button>
    </>
  );
}
