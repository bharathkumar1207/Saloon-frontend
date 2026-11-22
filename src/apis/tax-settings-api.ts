import { adminApiClient } from "./api-client";

export type TaxBase = "subtotal" | "after_discount";

export type TaxComponentConfig = {
  name: string;
  percent: number;
};

export type TaxSettings = {
  id: string;
  components: TaxComponentConfig[];
  tax_base: TaxBase;
  updated_at: string;
};

export function getTaxSettings(): Promise<TaxSettings> {
  return adminApiClient<TaxSettings>("/api/tax-settings/get", { method: "POST" });
}

export function updateTaxSettings(input: {
  components: TaxComponentConfig[];
  taxBase: TaxBase;
}): Promise<TaxSettings> {
  return adminApiClient<TaxSettings>("/api/tax-settings/update", { method: "POST", body: input });
}
