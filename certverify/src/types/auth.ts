export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = LoginRequest & {
  full_name: string;
};

export type RegisterResponse = {
  uid: string;
  email: string;
  display_name: string | null;
  message: string;
};

export type RefreshRequest = {
  refresh_token: string;
};

export type RefreshResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
};

export type LoginResponse = RefreshResponse & {
  token_type: string;
  uid: string;
  email: string;
  display_name: string | null;
};

export type PasswordResetRequest = {
  email: string;
};

export type PasswordResetResponse = {
  message: string;
};

export type UserProfile = {
  uid: string;
  email: string | null;
  display_name: string | null;
  email_verified: boolean;
  disabled: boolean;
  photo_url: string | null;
};

export type AuthValidationIssue = {
  loc: (string | number)[];
  msg: string;
  type: string;
};
