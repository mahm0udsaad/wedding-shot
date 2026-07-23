export type WeddingTheme = "classic" | "garden" | "midnight";

export type Wedding = {
  id: string;
  couple_names: string;
  event_date: string | null;
  public_token: string;
  is_upload_open: boolean;
  gallery_theme: WeddingTheme;
  camera_theme: WeddingTheme;
  created_at: string;
};

export type Photo = {
  id: string;
  wedding_id: string;
  storage_path: string;
  original_name: string | null;
  mime_type: string;
  size_bytes: number;
  status: "pending" | "uploaded" | "hidden";
  created_at: string;
};

export type GalleryPhoto = Photo & {
  signedUrl: string;
};
