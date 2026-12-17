import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_POST,
  COMPRESS_IMAGE_URL,
  detectImageFormat,
  validateImageFile,
} from "./ImageUploader";

const bytes = (values) => Uint8Array.from(values);

test("constants match the publishing requirements", () => {
  expect(MAX_IMAGES_PER_POST).toBe(2);
  expect(MAX_IMAGE_SIZE_BYTES).toBe(300 * 1024);
  expect(COMPRESS_IMAGE_URL).toBe("https://imresizer.com/resize-image-to-300kb");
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

test("accepts an image exactly 300 KB", async () => {
  const pngSignature = bytes([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
  ]);
  const exactLimit = {
    type: "image/png",
    size: 300 * 1024,
    slice: () => ({ arrayBuffer: async () => pngSignature.buffer }),
  };

  expect(await validateImageFile(exactLimit)).toBe("");
});

test("rejects files above 300 KB and shows the resize link", async () => {
  const big = new File([new Uint8Array(300 * 1024 + 1)], "photo.png", {
    type: "image/png",
  });
  const message = await validateImageFile(big);
  expect(message).toMatch(/300 KB or smaller/);
  expect(message).toContain(COMPRESS_IMAGE_URL);
});
