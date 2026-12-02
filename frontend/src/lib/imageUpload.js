// Turns a chosen image file into a URL that can be stored in Item.imageUrl.
// The backend only accepts a URL string (no file upload endpoint), so:
//  1) if Cloudinary env vars are set, the file is uploaded there and its https URL is returned;
//  2) otherwise the image is shrunk to <= 400px and returned as a data URL.
//     Data URLs are longer than 255 chars, so the Item.imageUrl column must be widened (see README).
const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const usesDataUrls = !(CLOUD && PRESET);

export async function imageToUrl(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose an image file (JPEG, PNG, GIF or WebP)');
  if (file.size > MAX_FILE_BYTES) throw new Error('Image must be 10 MB or smaller');

  if (!usesDataUrls) {
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', PRESET);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: form });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error?.message || 'Image upload failed');
    return data.secure_url;
  }
  return shrinkToDataUrl(file, 400);
}

function shrinkToDataUrl(file, max) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';                         // JPEG has no transparency
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image')); };
    img.src = url;
  });
}
