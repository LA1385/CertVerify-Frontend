"use client";

import { create } from "zustand";

export type CertType = "WAEC" | "NECO";

type UploadState = {
  certType: CertType | null;
  file: File | null;
  setCertType: (certType: CertType) => void;
  setFile: (file: File | null) => void;
};

export const useUploadStore = create<UploadState>((set) => ({
  certType: null,
  file: null,
  setCertType: (certType) => set({ certType }),
  setFile: (file) => set({ file }),
}));