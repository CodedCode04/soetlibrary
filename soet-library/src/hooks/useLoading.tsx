"use client";

import { useState, useCallback, ReactNode } from "react";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";

interface UseLoadingReturn {
  isLoading: boolean;
  startLoading: () => void;
  stopLoading: () => void;
  withLoading: <T>(fn: () => Promise<T>) => Promise<T>;
}

export function useLoading(): UseLoadingReturn {
  const [isLoading, setIsLoading] = useState(false);

  const startLoading = useCallback(() => {
    setIsLoading(true);
  }, []);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
  }, []);

  const withLoading = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      startLoading();
      try {
        const result = await fn();
        return result;
      } finally {
        stopLoading();
      }
    },
    [startLoading, stopLoading]
  );

  return {
    isLoading,
    startLoading,
    stopLoading,
    withLoading,
  };
}

interface PageLoadingStateProps {
  isLoading: boolean;
  error?: string | null;
  children: ReactNode;
  skeleton?: ReactNode;
}

export function PageLoadingState({
  isLoading,
  error,
  children,
  skeleton,
}: PageLoadingStateProps) {
  if (error) {
    return (
      <div className="alert alert-danger" role="alert">
        <strong>Error loading page:</strong> {error}
      </div>
    );
  }

  if (isLoading) {
    return skeleton || <SkeletonLoader />;
  }

  return <>{children}</>;
}
