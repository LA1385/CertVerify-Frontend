"use client";

import { create } from "zustand";

type RegistrationHandoff = {
  email: string;
  message: string;
};

type AuthState = {
  registrationHandoff: RegistrationHandoff | null;
};

export const useAuthStore = create<AuthState>(() => ({
  registrationHandoff: null,
}));
