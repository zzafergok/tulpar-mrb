import * as ImageManipulator from 'expo-image-manipulator';
import { apiClient } from '@/core/api/api';

export async function uploadResizedAvatar(localUri: string): Promise<string> {
  const manipulated = await ImageManipulator.manipulateAsync(
    localUri,
    [{ resize: { width: 512 } }],
    { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
  );

  const fileRes = await fetch(manipulated.uri);
  const blob = await fileRes.blob();

  const presign = await apiClient.files.createUploadUrl({
    body: {
      purpose: 'avatar',
      contentType: 'image/jpeg',
      sizeBytes: blob.size || 1024,
      fileName: 'avatar.jpg',
    },
  });

  const putRes = await fetch(presign.data.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/jpeg' },
    body: blob,
  });

  if (!putRes.ok) {
    throw new Error('Failed to upload image to presigned URL');
  }

  const confirmed = await apiClient.files.confirmUpload({
    params: { id: presign.data.fileId },
  });

  return confirmed.data.url;
}
