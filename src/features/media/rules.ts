/** What the media library accepts. Shared by the upload form and the server. */
export const mediaRules = {
  image: { types: ["image/webp", "image/png", "image/jpeg"], maxBytes: 15 * 1024 * 1024 },
  video: { types: ["video/mp4", "video/webm"], maxBytes: 50 * 1024 * 1024 },
} as const;

export const acceptedMedia = [...mediaRules.image.types, ...mediaRules.video.types].join(",");
