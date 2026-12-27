import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_POST,
  detectImageFormat,
  validateImageFile,
} from "./ImageUploader";
import {
  imageSizeError,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_POST_IMAGE_UPLOAD_BYTES,
} from "../../utils/imageUpload";

const bytes = (values) => Uint8Array.from(values);

test("publishing allows images up to 3 MB", () => {
  expect(MAX_IMAGES_PER_POST).toBe(4);
  expect(MAX_IMAGE_SIZE_BYTES).toBe(3 * 1024 * 1024);
  expect(MAX_IMAGE_SIZE_BYTES).toBe(MAX_POST_IMAGE_UPLOAD_BYTES);
});

test("dashboard uploads accept images above 300 KB up to 10 MB", () => {
  expect(imageSizeError({ size: 2 * 1024 * 1024 })).toBe("");
  expect(imageSizeError({ size: MAX_IMAGE_UPLOAD_BYTES + 1 })).toMatch(/10 MB/);
});

test("detects supported formats from their content signatures", () => {
  expect(detectImageFormat(bytes([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(
    "jpeg"
  );
  expect(
    detectImageFormat(
      bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
    )
  ).toBe("png");
  expect(
    detectImageFormat(
      bytes([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
    )
  ).toBe("webp");
  expect(detectImageFormat(bytes([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]))).toBe(
    null
  );
});

test("rejects a missing file", async () => {
  expect(await validateImageFile(null)).toBeTruthy();
});

test("rejects unsupported mime types", async () => {
  const file = new File([bytes([0, 0, 0, 0])], "photo.gif", {
    type: "image/gif",
  });
  expect(await validateImageFile(file)).toMatch(/JPEG/);
});

test("accepts an image larger than the former 300 KB limit", async () => {
  const pngSignature = bytes([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
  ]);
  const largerImage = {
    type: "image/png",
    size: 2 * 1024 * 1024,
    slice: () => ({ arrayBuffer: async () => pngSignature.buffer }),
  };

  expect(await validateImageFile(largerImage)).toBe("");
});

test("rejects post images larger than 3 MB while general dashboard uploads retain 10 MB", async () => {
  const big = new File([new Uint8Array(MAX_IMAGE_SIZE_BYTES + 1)], "photo.png", {
    type: "image/png",
  });
  const message = await validateImageFile(big);
  expect(message).toMatch(/3 MB or smaller/);
  expect(MAX_IMAGE_UPLOAD_BYTES).toBe(10 * 1024 * 1024);
});
