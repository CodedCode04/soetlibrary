"use client";

import { ReactNode, Suspense } from "react";
import SkeletonLoader from "./SkeletonLoader";

interface LoadingWrapperProps {
  children: ReactNode;
  fallback?: ReactNode;
  type?: string; 
}

export function LoadingWrapper({
  children,
  fallback,
}: LoadingWrapperProps) {
  return (
    <Suspense fallback={fallback || <SkeletonLoader />}>
      {children}
    </Suspense>
  );
}

export function PageLoading() {
  return <SkeletonLoader />;
}

