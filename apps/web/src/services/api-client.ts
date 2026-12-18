import axios, { AxiosError, type AxiosInstance } from "axios";
import { useAuthStore } from "@/store/use-auth-store";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  code: string;
  errors: unknown[];
}

export class ApiError extends Error {
  public statusCode: number;
  public code: string;

  constructor(response: ApiErrorResponse) {
    super(response.message);
    this.name = "ApiError";
    this.statusCode = response.statusCode;
    this.code = response.code;
  }
}

function toApiError(error: unknown): ApiError {
  if (error instanceof AxiosError) {
    const data = error.response?.data as Partial<ApiErrorResponse> | undefined;
    return new ApiError({
      success: false,
      statusCode: data?.statusCode ?? error.response?.status ?? 500,
      message: data?.message ?? error.message ?? "Something went wrong",
      code: data?.code ?? "UNKNOWN_ERROR",
      errors: data?.errors ?? [],
    });
  }
  return new ApiError({
    success: false,
    statusCode: 500,
    message: error instanceof Error ? error.message : "Something went wrong",
    code: "UNKNOWN_ERROR",
    errors: [],
  });
}

function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "data" in payload) {
    const body = payload as { data: unknown; meta?: unknown; summary?: unknown };
    if (body.meta) {
      const result: Record<string, unknown> = { data: body.data, meta: body.meta };
      if ("summary" in body) result.summary = body.summary;
      return result as T;
    }
    return body.data as T;
  }
  return payload as T;
}

class ApiClient {
  private instance: AxiosInstance;

  constructor() {
    this.instance = axios.create({
      baseURL: API_BASE_URL,
      withCredentials: true,
      headers: { "Content-Type": "application/json" },
    });

    this.instance.interceptors.request.use((config) => {
      const accessToken = useAuthStore.getState().accessToken;
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
      return config;
    });
  }

  async get<T>(endpoint: string): Promise<T> {
    try {
      const response = await this.instance.get(endpoint);
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }

  async post<T>(endpoint: string, body?: unknown): Promise<T> {
    try {
      const response = await this.instance.post(endpoint, body);
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }

  async put<T>(endpoint: string, body?: unknown): Promise<T> {
    try {
      const response = await this.instance.put(endpoint, body);
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }

  async patch<T>(endpoint: string, body?: unknown): Promise<T> {
    try {
      const response = await this.instance.patch(endpoint, body);
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }

  async delete<T>(endpoint: string): Promise<T> {
    try {
      const response = await this.instance.delete(endpoint);
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }

  /** Raw binary GET (e.g. a PDF download) — bypasses the {data,meta} JSON unwrap. */
  async getBlob(endpoint: string): Promise<Blob> {
    try {
      const response = await this.instance.get(endpoint, { responseType: "blob" });
      return response.data as Blob;
    } catch (error) {
      throw toApiError(error);
    }
  }

  /** Raw text GET (e.g. print-friendly HTML) — bypasses the {data,meta} JSON unwrap. */
  async getText(endpoint: string): Promise<string> {
    try {
      const response = await this.instance.get(endpoint, { responseType: "text" });
      return response.data as string;
    } catch (error) {
      throw toApiError(error);
    }
  }

  async postForm<T>(endpoint: string, formData: FormData): Promise<T> {
    try {
      const response = await this.instance.post(endpoint, formData, {
        headers: { "Content-Type": null },
      });
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }

  async patchForm<T>(endpoint: string, formData: FormData): Promise<T> {
    try {
      const response = await this.instance.patch(endpoint, formData, {
        headers: { "Content-Type": null },
      });
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }

  /**
   * PUT with a native FormData body. Do not set Content-Type manually —
   * axios detects FormData and generates the correct multipart boundary itself.
   */
  async putForm<T>(endpoint: string, formData: FormData): Promise<T> {
    try {
      // Delete the instance's default `application/json` content-type so the
      // browser sets `multipart/form-data` with the correct boundary itself.
      // Without this the JSON default leaks through and the API rejects the
      // upload with "the request is not multipart".
      const response = await this.instance.put(endpoint, formData, {
        headers: { "Content-Type": null },
      });
      return unwrap<T>(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  }
}

export const apiClient = new ApiClient();
