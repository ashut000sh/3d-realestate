// Photos of a listing that someone chose on their computer. Same limits as the server
// (docs/API.md -> LISTINGS.UPLOAD_IMAGES).
export const MAX_PHOTOS = 10;
export const MAX_PHOTO_MB = 5;
export const PHOTO_TYPES = "image/jpeg,image/png"; // for <input type="file" accept>

// What is wrong with these files, or "". room: how many photos the listing can still take.
export function photoProblem(files, room = MAX_PHOTOS) {
  if (files.length > room) {
    return room < MAX_PHOTOS
      ? `A listing can have ${MAX_PHOTOS} photos. There is room for ${room} more.`
      : `A listing can have at most ${MAX_PHOTOS} photos.`;
  }
  const bad = files.find(
    (file) => !PHOTO_TYPES.split(",").includes(file.type) || file.size > MAX_PHOTO_MB * 1024 * 1024,
  );
  return bad
    ? `${bad.name} cannot be used. Choose JPG or PNG photos up to ${MAX_PHOTO_MB} MB.`
    : "";
}
