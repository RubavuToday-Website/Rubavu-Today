export const MAX_IMAGE_UPLOAD_BYTES = 300 * 1024;
export const MAX_IMAGE_UPLOAD_KB = MAX_IMAGE_UPLOAD_BYTES / 1024;
export const COMPRESS_IMAGE_URL = "https://imresizer.com/resize-image-to-300kb";

export const IMAGE_SIZE_ERROR_MESSAGE = `Ifoto ni nini cyane. Buri foto ntiburenze ${MAX_IMAGE_UPLOAD_KB} KB. Kanda hano uyike: ${COMPRESS_IMAGE_URL}`;

export const imageSizeError = (file) => {
  if (!file) return "";
  if (Number(file.size) > MAX_IMAGE_UPLOAD_BYTES) {
    return IMAGE_SIZE_ERROR_MESSAGE;
  }
  return "";
};
