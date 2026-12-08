const MAX_EDGE = 1600;
const MAX_FILE_SIZE = 12 * 1024 * 1024;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('이미지를 열지 못했어요. 다른 사진으로 시도해 주세요.'));
    };
    image.src = url;
  });
}

/** 고른 사진을 화면에 띄우기 좋은 크기로 줄이고 jpg로 바꾼다. */
export async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('사진 파일(jpg, png 등)만 올릴 수 있어요.');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('12MB 이하 사진만 올릴 수 있어요.');
  }

  const image = await loadImageElement(file);
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  const scale = longest > MAX_EDGE ? MAX_EDGE / longest : 1;
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('이미지를 처리하지 못했어요.');
  }
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.86);
  });
  if (!blob) {
    throw new Error('이미지를 변환하지 못했어요.');
  }
  return blob;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const index = result.indexOf(',');
      resolve(index >= 0 ? result.slice(index + 1) : '');
    };
    reader.onerror = () => reject(new Error('이미지를 읽지 못했어요.'));
    reader.readAsDataURL(blob);
  });
}