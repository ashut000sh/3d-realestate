// Step 2 of listing a property: choose photos, look at them, upload them. Can be skipped.
// <PhotosStep listing={listing} onDone={() => ...} />
import { useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Notice from "../../components/Notice.jsx";
import { uploadListingImages } from "../../services/listings.service.js";
import { MAX_PHOTOS, MAX_PHOTO_MB, PHOTO_TYPES, photoProblem } from "../../utils/photoFiles.js";

let nextId = 1; // React needs a name for each photo, and two files can be called the same

function Preview({ file, isCover, onRemove }) {
  const [url] = useState(() => URL.createObjectURL(file));
  return (
    <li className="relative">
      <img
        src={url}
        onLoad={() => URL.revokeObjectURL(url)} // it is on the screen: free the memory
        alt={file.name}
        className="aspect-4/3 w-full animate-fade-in rounded-photo bg-subtle object-cover"
      />
      {isCover && (
        <span className="absolute bottom-2 left-2 rounded-full bg-surface px-3 py-1 text-xs font-semibold shadow-soft">
          Cover
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
        className="group absolute top-0 right-0 flex h-11 w-11 items-center justify-center rounded-md"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface shadow-soft transition-colors group-hover:text-danger">
          <Icon name="x" className="h-4 w-4" />
        </span>
      </button>
    </li>
  );
}

export default function PhotosStep({ listing, onDone }) {
  const [photos, setPhotos] = useState([]); // [{ id, file }]
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function add(fileList) {
    setDragging(false);
    const files = [...fileList];
    const problem = photoProblem(files, MAX_PHOTOS - photos.length);
    setError(problem);
    if (!problem) setPhotos([...photos, ...files.map((file) => ({ id: nextId++, file }))]);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (photos.length === 0) return setError("Choose at least one photo, or skip this step.");
    setBusy(true);
    setError("");
    try {
      await uploadListingImages(
        listing.id,
        photos.map((photo) => photo.file),
      );
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p>
        Buyers look at the photos first. Add up to {MAX_PHOTOS}. The first one is the cover in
        search results.
      </p>
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          add(event.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed px-4 py-12 text-center transition-colors hover:border-primary hover:bg-primary-soft/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
          dragging ? "border-primary bg-primary-soft" : "border-control/60 bg-background"
        }`}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-card bg-primary text-on-ink">
          <Icon name="upload" className="h-6 w-6" />
        </span>
        <span className="mt-4 text-lg font-semibold tracking-tight">
          Choose photos or drop them here
        </span>
        <span className="mt-1 text-sm text-muted">JPG or PNG, up to {MAX_PHOTO_MB} MB each</span>
        <input
          type="file"
          accept={PHOTO_TYPES}
          multiple
          className="sr-only"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = ""; // so that a removed photo can be chosen again
          }}
        />
      </label>
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map(({ id, file }, i) => (
            <Preview
              key={id}
              file={file}
              isCover={i === 0}
              onRemove={() => setPhotos(photos.filter((photo) => photo.id !== id))}
            />
          ))}
        </ul>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onDone} disabled={busy}>
          Skip this step
        </Button>
        <Button type="submit" loading={busy}>
          {busy ? "Uploading" : "Upload and continue"}
        </Button>
      </div>
    </form>
  );
}
