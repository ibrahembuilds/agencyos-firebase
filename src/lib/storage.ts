import { uuid } from "./browser";
import { supabase } from "./supabase";

type PublicBucket = "brand-assets" | "project-images";

const MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  zip: "application/zip",
};

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp"];
const ATTACHMENT_EXTENSIONS = Object.keys(MIME_TYPES);

export const ACCEPT_IMAGES = IMAGE_EXTENSIONS.map((ext) => `.${ext}`).join(",");
export const ACCEPT_ATTACHMENTS = ATTACHMENT_EXTENSIONS.map((ext) => `.${ext}`).join(",");

/** Checks a file against the same limits as the storage buckets, with clearer messages. */
function prepare(file: File, extensions: string[], maxMegabytes: number) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!extensions.includes(extension))
    throw new Error(`This file type isn't supported. Use ${extensions.join(", ")}.`);
  if (file.size > maxMegabytes * 1024 * 1024)
    throw new Error(`This file is too large. The limit is ${maxMegabytes} MB.`);
  // Browsers disagree about, or leave out, the type of some files.
  return { extension, file: new File([file], file.name, { type: MIME_TYPES[extension] }) };
}

export async function uploadImage(bucket: PublicBucket, image: File): Promise<string> {
  const { extension, file } = prepare(image, IMAGE_EXTENSIONS, 5);
  const path = `${uuid()}.${extension}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function removeImage(bucket: PublicBucket, publicUrl: string) {
  const path = decodeURIComponent(publicUrl.split(`/object/public/${bucket}/`)[1] ?? "");
  if (!path) return;
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw error;
}

/** Uploads a visitor's file. Only the owner can read it back. */
export async function uploadAttachment(attachment: File): Promise<string> {
  const { extension, file } = prepare(attachment, ATTACHMENT_EXTENSIONS, 10);
  const path = `incoming/${uuid()}.${extension}`;
  const { error } = await supabase.storage.from("lead-attachments").upload(path, file);
  if (error) throw error;
  return path;
}

/** A link to a private attachment that stops working after a minute. */
export async function attachmentUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from("lead-attachments")
    .createSignedUrl(path, 60, { download: true });
  if (error) throw error;
  return data.signedUrl;
}

export async function removeAttachment(path: string) {
  const { error } = await supabase.storage.from("lead-attachments").remove([path]);
  if (error) throw error;
}
