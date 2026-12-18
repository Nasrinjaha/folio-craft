// Admin media library responses (docs/api.md#media). Never the Cloudinary API secret.

/** What the browser needs for one signed upload straight to Cloudinary. */
export interface MediaSignature {
  signature: string;
  timestamp: number;
  folder: string;
  apiKey: string;
  cloudName: string;
  /** Comma-separated, signed: send it back unchanged as `allowed_formats`. */
  allowedFormats: string;
}

export interface MediaItem {
  id: number;
  cloudinaryPublicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  altText: string;
  createdAt: string;
}

/** Where an image is referenced. Only `postBlocks` blocks a delete (409 MEDIA_IN_USE). */
export interface MediaUsage {
  ownerPhoto: boolean;
  postCovers: { id: number; title: string }[];
  projects: { id: number; name: string }[];
  postBlocks: { postId: number; title: string }[];
}

export interface MediaLibraryItem extends MediaItem {
  usedIn: MediaUsage;
}
