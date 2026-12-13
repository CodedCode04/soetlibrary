"use client";

import { Toaster, toast as hotToast } from "react-hot-toast";

export const toast = {
  success: (message: string) =>
    hotToast.success(message, {
      style: {
        border: "1px solid #27ae60",
      },
    }),
  error: (message: string) =>
    hotToast.error(message, {
      style: {
        border: "1px solid #e74c3c",
      },
    }),
  warning: (message: string) =>
    hotToast(message, {
      icon: "⚠️",
      style: {
        background: "#f39c12",
        color: "#fff",
      },
    }),
};

export default function Toast() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          borderRadius: "0.5rem",
        },
      }}
    />
  );
}
