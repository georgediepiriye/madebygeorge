const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

function cloudinaryAssetUrl(publicId: string, transformation: string, extension: string) {
  const id = publicId.split('/').map(encodeURIComponent).join('/');
  return cloudName ? `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload/${transformation}/${id}.${extension}` : '';
}

export function videoUrl(publicId: string) {
  return cloudinaryAssetUrl(publicId, 'q_auto,f_auto', 'mp4');
}

export function posterUrl(publicId: string) {
  return cloudinaryAssetUrl(publicId, 'so_auto,w_900,c_limit,q_auto', 'jpg');
}
