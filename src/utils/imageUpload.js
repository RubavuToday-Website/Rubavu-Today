export const MAX_IMAGE_UPLOAD_MB = 10;
export const MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_MB * 1024 * 1024;
export const MAX_POST_IMAGE_UPLOAD_MB = 3;
export const MAX_POST_IMAGE_UPLOAD_BYTES = MAX_POST_IMAGE_UPLOAD_MB * 1024 * 1024;

export const IMAGE_SIZE_ERROR_MESSAGE = `Ifoto nini cyane. Buri foto ntirenze ${MAX_IMAGE_UPLOAD_MB} MB.`;

export const imageSizeError = (file) => {
  if (!file) return "";
  if (Number(file.size) > MAX_IMAGE_UPLOAD_BYTES) {
    return IMAGE_SIZE_ERROR_MESSAGE;
  }
  return "";
};
