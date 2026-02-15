import { supabase } from './client';

export type StorageBucket = 'avatars' | 'photos' | 'chat-media' | 'diary-photos' | 'face-readings' | 'palm-readings';

export interface UploadResult {
  path: string | null;
  publicUrl: string | null;
  error: Error | null;
}

export async function uploadFile(
  bucket: StorageBucket,
  filePath: string,
  file: Blob | ArrayBuffer | File,
  contentType?: string,
): Promise<UploadResult> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      contentType,
      upsert: true,
      cacheControl: '3600',
    });

  if (error) {
    return { path: null, publicUrl: null, error: new Error(error.message) };
  }

  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(data.path);

  return {
    path: data.path,
    publicUrl: urlData.publicUrl,
    error: null,
  };
}

export function getPublicUrl(bucket: StorageBucket, filePath: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function deleteFile(
  bucket: StorageBucket,
  filePaths: string[],
): Promise<{ error: Error | null }> {
  const { error } = await supabase.storage.from(bucket).remove(filePaths);
  return { error: error ? new Error(error.message) : null };
}

export async function downloadFile(
  bucket: StorageBucket,
  filePath: string,
): Promise<{ data: Blob | null; error: Error | null }> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .download(filePath);
  return {
    data,
    error: error ? new Error(error.message) : null,
  };
}

export function getSignedUrl(
  bucket: StorageBucket,
  filePath: string,
  expiresIn: number = 3600,
): Promise<{ signedUrl: string | null; error: Error | null }> {
  return supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, expiresIn)
    .then(({ data, error }) => ({
      signedUrl: data?.signedUrl ?? null,
      error: error ? new Error(error.message) : null,
    }));
}
