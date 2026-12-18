import { useMutation } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ConvertUnitPayload, ConvertUnitResult } from "@/types/unit";

/** Reusable unit-conversion helper — every module that converts a quantity between units should call this. */
export function useConvertUnits() {
  return useMutation<ConvertUnitResult, ApiError, ConvertUnitPayload>({
    mutationFn: (payload) => apiClient.post<ConvertUnitResult>("/products/units/convert", payload),
  });
}
