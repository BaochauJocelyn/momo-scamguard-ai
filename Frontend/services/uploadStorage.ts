
import type { StoredUploadCase } from "@/types/scamguard";

const DB_NAME = "scamguard_demo";
const STORE_NAME = "upload_cases";
const DB_VERSION = 1;

/**
 * Mở kết nối IndexedDB.
 */
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("IndexedDB chỉ hoạt động trên trình duyệt."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "caseId",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Lưu một Case vào IndexedDB.
 */
export async function saveDemoUploadCase(
  data: StoredUploadCase
): Promise<void> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).put(data);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

/**
 * Lấy thông tin Case theo Case ID.
 */
export async function getDemoUploadCase(
  caseId: string
): Promise<StoredUploadCase | undefined> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");

    const request = transaction
      .objectStore(STORE_NAME)
      .get(caseId);

    request.onsuccess = () => {
      db.close();
      resolve(request.result as StoredUploadCase | undefined);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

/**
 * Cập nhật thông tin Case.
 * Hỗ trợ cả Partial object và callback.
 */
export async function updateDemoUploadCase(
  caseId: string,
  updates:
    | Partial<StoredUploadCase>
    | ((current: StoredUploadCase) => StoredUploadCase)
): Promise<StoredUploadCase> {
  const existing = await getDemoUploadCase(caseId);

  if (!existing) {
    throw new Error(`Không tìm thấy Case ID: ${caseId}`);
  }

  const updated =
    typeof updates === "function"
      ? updates(existing)
      : {
          ...existing,
          ...updates,
          caseId,
        };

  await saveDemoUploadCase(updated);

  return updated;
}

/**
 * Xóa một Case khỏi IndexedDB.
 */
export async function deleteDemoUploadCase(
  caseId: string
): Promise<void> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).delete(caseId);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}
