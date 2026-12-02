import { useState } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onUpload: (file: File) => Promise<{ url: string }>;
};

export function ImageField({ label, value, onChange, onUpload }: Props) {
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setUploadError("");
    try {
      const { url } = await onUpload(file);
      onChange(url);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-image-field">
      <label>
        {label}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/… or /uploads/…"
        />
      </label>
      <div className="admin-image-row">
        {value ? <img src={value} alt="" className="admin-thumb" /> : null}
        <label className="admin-upload">
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          {busy ? "Uploading…" : "Upload image"}
        </label>
      </div>
      {uploadError ? <p className="admin-error">{uploadError}</p> : null}
    </div>
  );
}