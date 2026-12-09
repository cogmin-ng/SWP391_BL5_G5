import { useState } from "react";
import { FormField } from "./FormField.jsx";
import { validateMedia } from "../../utils/validateMedia.js";
export function MediaUploadField({ kind = "image", onSelect, label }) {
  const [error, setError] = useState("");
  return (
    <FormField
      type="file"
      label={
        label ||
        (kind === "image"
          ? "Ảnh JPG/PNG, tối đa 2 MB"
          : "Audio MP3, tối đa 5 MB")
      }
      accept={kind === "image" ? ".jpg,.jpeg,.png" : ".mp3"}
      error={error}
      onChange={async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          await validateMedia(file, kind);
          setError("");
          const reader = new FileReader();
          reader.onload = () => onSelect(reader.result);
          reader.readAsDataURL(file);
        } catch (err) {
          setError(err.message);
        }
      }}
    />
  );
}
