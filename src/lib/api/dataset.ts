import JSZip from "jszip";

export const FILE_UPLOAD_CHUNK_SIZE = 10 * 1024 * 1024; // 10MiB

export interface DatasetUploadInitRequest {
  name: string;
}

export interface DatasetUploadInitResponse {
  id: string;
}

// Presign URL 발급
export interface DatasetUploadPresignRequest {
  id: string;
  part_number: number;
}
export interface DatasetUploadPresignResponse {
  url: string;
}
export const getDatasetPresignedUrl = async (
  req: DatasetUploadPresignRequest
): Promise<DatasetUploadPresignResponse> => {
  const res = await fetch(`/api/v1/datasets/upload/presign`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`Presign response status code: ${res.status}`);
  return await res.json();
};

// 업로드 완료
export interface DatasetUploadCompleteRequest {
  id: string;
  parts: DatasetUploadCompletePartRequest[];
}
export const completeDatasetUpload = async (req: DatasetUploadCompleteRequest): Promise<void> => {
  const res = await fetch(`/api/v1/datasets/upload/complete`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`Complete response status code: ${res.status}`);
};

// 업로드 중단
export interface DatasetUploadAbortRequest {
  id: string;
}
export const abortDatasetUpload = async (req: DatasetUploadAbortRequest): Promise<void> => {
  const res = await fetch(`/api/v1/datasets/upload/abort`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`Abort response status code: ${res.status}`);
};

// 단일 데이터셋 조회
export const getDatasetById = async (id: string): Promise<DatasetInfo> => {
  const res = await fetch(`/api/v1/datasets/${id}`, {
    method: "GET",
    credentials: "include"
  });
  if (!res.ok) throw new Error(`Get dataset response status code: ${res.status}`);
  return await res.json();
};

// 데이터셋 수정
export interface UpdateDatasetRequest {
  name: string;
}
export const updateDataset = async (
  id: string,
  req: UpdateDatasetRequest
): Promise<DatasetInfo> => {
  const res = await fetch(`/api/v1/datasets/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`Update dataset response status code: ${res.status}`);
  return await res.json();
};

export interface DatasetUploadCompletePartRequest {
  part_number: number;
  e_tag: string;
}

export interface DatasetInfo {
  id: string;
  name: string;
  is_uploaded: boolean;
  created_at: string;
  updated_at: string;
}

export interface DatasetImageInfo {
  width: number;
  height: number;
  channels: number;
}

export const getFirstImageInfoFromZip = async (zipFile: File): Promise<DatasetImageInfo> => {
  const zip = await JSZip.loadAsync(zipFile);

  const imageEntry = Object.values(zip.files).find(
    (entry) =>
      !entry.dir &&
      (entry.name.toLowerCase().endsWith(".jpeg") ||
        entry.name.toLowerCase().endsWith(".jpg") ||
        entry.name.toLowerCase().endsWith(".png"))
  );

  if (!imageEntry) {
    throw new Error("ZIP 안에 지원되는 이미지 파일이 없습니다.");
  }

  const blob = await imageEntry.async("blob");
  return await new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;

      const ctx = canvas.getContext("2d");
      if (!ctx) throw "Cannot get the canvas context.";

      ctx.drawImage(img, 0, 0);

      const imgData = ctx.getImageData(0, 0, img.width, img.height).data;

      let hasAlpha = false;
      for (let i = 3; i < imgData.length; i += 4) {
        if (imgData[i] < 255) {
          hasAlpha = true;
          break;
        }
      }

      URL.revokeObjectURL(img.src);
      resolve({
        width: img.width,
        height: img.height,
        channels: hasAlpha ? 4 : 3
      });
    };
    img.onerror = () => reject(new Error("이미지 로드에 실패했습니다."));

    img.src = URL.createObjectURL(blob);
  });
};

export const uploadCustomDataset = async (
  name: string,
  file: File,
  progressCallback: (current: number, size: number) => void,
  abortController?: AbortController
): Promise<string> => {
  let datasetId = null;

  try {
    if (!(file.type === "application/zip" || file.type === "application/x-zip-compressed")) {
      throw new Error(`The custom dataset must be ZIP file type not "${file.type}".`);
    }

    // Get the ZIP file content image size.
    const imageInfo = await getFirstImageInfoFromZip(file);
    console.log("First image info from the dataset ZIP:", imageInfo);

    // upload init
    const initRes = await fetch(`/api/v1/datasets/upload/init`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: name,
        image_size: [imageInfo.width, imageInfo.width, imageInfo.channels]
      }),
      signal: abortController?.signal
    });

    if (!initRes.ok) {
      throw new Error(`The init response status code is ${initRes.status}.`);
    }

    const initData: DatasetUploadInitResponse = await initRes.json();
    datasetId = initData.id;

    // upload progress
    const chunkCount = Math.floor(file.size / FILE_UPLOAD_CHUNK_SIZE) + 1;
    const uploadedParts: DatasetUploadCompletePartRequest[] = [];

    progressCallback(0, chunkCount);

    for (let partNumber = 0; partNumber < chunkCount; partNumber++) {
      // 취소 체크
      if (abortController?.signal.aborted) {
        throw new Error("Upload cancelled");
      }

      const start = partNumber * FILE_UPLOAD_CHUNK_SIZE;
      const end = (partNumber + 1) * FILE_UPLOAD_CHUNK_SIZE;
      const chunk =
        partNumber < FILE_UPLOAD_CHUNK_SIZE ? file.slice(start, end) : file.slice(start);

      // upload presign
      const presignRes = await fetch(`/api/v1/datasets/upload/presign`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id: datasetId,
          part_number: partNumber
        }),
        signal: abortController?.signal
      });

      if (!presignRes.ok) {
        throw new Error(`The presign response status code is ${presignRes.status}.`);
      }

      const presignData: DatasetUploadPresignResponse = await presignRes.json();

      // S3 upload
      const s3Res = await fetch(presignData.url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/octet-stream"
        },
        body: chunk,
        signal: abortController?.signal
      });

      if (!s3Res.ok) {
        throw new Error(`The S3 response status code is ${presignRes.status}.`);
      }

      uploadedParts.push({
        part_number: partNumber,
        e_tag: s3Res.headers.get("Etag")?.replaceAll('"', "") ?? "?"
      });

      progressCallback(partNumber + 1, chunkCount);
    }

    // upload complete
    const completeReq: DatasetUploadCompleteRequest = {
      id: datasetId,
      parts: uploadedParts
    };

    const completeRes = await fetch(`/api/v1/datasets/upload/complete`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(completeReq),
      signal: abortController?.signal
    });

    if (!completeRes.ok) {
      throw new Error(`The complete response status code is ${completeRes.status}.`);
    }

    return datasetId;
  } catch (err: unknown) {
    console.error("Cannot upload the custom dataset.", err);

    // upload abort
    try {
      if (datasetId != null) {
        await fetch(`/api/v1/datasets/upload/abort`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            id: datasetId
          }),
          signal: abortController?.signal
        });
      }
    } catch {
      // no-op
    }

    throw err;
  }
};

export const deleteCustomDataset = async (id: string) => {
  try {
    const res = await fetch(`/api/v1/datasets/${id}`, {
      method: "DELETE",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      }
    });

    if (!res.ok) {
      if (res.status === 404) {
        // 없는 데이터 삭제 시도 시 404 를 반환하기떄문에
        // 404면 이미 없는 것이므로 성공으로 간주
        console.log(`Dataset ${id} not found (404), treating as successful deletion`);
        return;
      }
      let errorMessage = `The delete response status code is ${res.status}.`;
      try {
        const errorData = await res.json();
        if (errorData.message) {
          errorMessage += ` Server message: ${errorData.message}`;
        }
      } catch {
        // JSON 파싱 실패 시 무시
      }
      throw new Error(errorMessage);
    }
  } catch (err: unknown) {
    console.error("Cannot delete the custom dataset.", err);
    throw err;
  }
};

export const getCustomDatasets = async (): Promise<DatasetInfo[]> => {
  try {
    const res = await fetch(`/api/v1/datasets`, {
      method: "GET",
      credentials: "include"
    });

    if (!res.ok) {
      throw new Error(`The get datasets response status code is ${res.status}.`);
    }

    return await res.json();
  } catch (err: unknown) {
    console.error("Cannot get custom datasets.", err);
    throw err;
  }
};
