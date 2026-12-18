export interface IdConfigurationResponse {
  id: string;
  module: string;
  isEnabled: boolean;
  prefix: string;
  separator: string;
  format: string;
  counterDigits: number;
  startingCounter: number;
  currentCounter: number;
  dateFormat: string | null;
  randomLength: number | null;
  preview: string;
  createdAt: string;
  updatedAt: string;
}
