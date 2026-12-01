export function formatRupiah(num: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0
  }).format(Number(num) || 0);
}

export function isImageAvatar(val?: string): boolean {
  const v = (val || "").trim();
  return v.startsWith("http://") || v.startsWith("https://") || v.startsWith("data:");
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export async function compressImageToDataUrl(file: File, maxSize = 400, quality = 0.82): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar (JPG, PNG, WEBP, GIF).");
  }

  if (file.type === "image/gif" || file.type === "image/svg+xml") {
    const raw = await fileToBase64(file);
    if (raw.length > 900000) {
      throw new Error("Ukuran gambar GIF/SVG terlalu besar (maksimal ~650KB).");
    }
    return raw;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const renderScaled = (limit: number, q: number): string => {
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > limit || height > limit) {
        if (width >= height) {
          height = Math.round((height * limit) / width);
          width = limit;
        } else {
          width = Math.round((width * limit) / height);
          height = limit;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas tidak tersedia untuk memproses gambar.");
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const webp = canvas.toDataURL("image/webp", q);
      if (webp.startsWith("data:image/webp")) {
        return webp;
      }
      return canvas.toDataURL("image/jpeg", q);
    };

    let result = renderScaled(maxSize, quality);
    if (result.length > 900000) {
      result = renderScaled(256, 0.7);
    }
    if (result.length > 900000) {
      throw new Error("Ukuran foto masih terlalu besar setelah dikompresi.");
    }
    return result;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
