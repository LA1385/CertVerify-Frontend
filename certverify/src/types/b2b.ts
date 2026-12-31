export type B2BApiKeySummary = {
  id: string;
  name: string;
  masked_key: string;
  credits: number;
  is_active: boolean;
  created_at: string;
};

export type GenerateB2BApiKeyResponse = B2BApiKeySummary & {
  api_key: string;
  message: string;
};

export type RotateB2BApiKeyResponse = Omit<GenerateB2BApiKeyResponse, "created_at">;

export type ListB2BApiKeysResponse = {
  count: number;
  page: number;
  page_size: number;
  api_keys: B2BApiKeySummary[];
};
