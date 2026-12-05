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

export type LoginResponse = {
  access_token: string;
  expires_in: number;
};

export type AuthValidationIssue = {
  loc: (string | number)[];
  msg: string;
  type: string;
};
