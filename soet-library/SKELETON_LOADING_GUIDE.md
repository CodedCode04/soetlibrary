/**
 * SKELETON LOADING SYSTEM - Usage Guide
 * 
 * This document explains how to implement loading skeletons across the Next.js application.
 * The skeleton system is designed to match the old Flask website design perfectly.
 */

// ============================================================================
// 1. AUTOMATIC LOADING (Recommended - Next.js Streaming)
// ============================================================================

/**
 * Next.js automatically uses loading.tsx files during page transitions.
 * 
 * File structure:
 * app/(authenticated)/
 *   ├── dashboard/
 *   │   ├── page.tsx
 *   │   └── loading.tsx  <- Shows while page.tsx is loading
 *   ├── books/
 *   │   ├── page.tsx
 *   │   ├── loading.tsx
 *   │   ├── [id]/
 *   │   │   ├── page.tsx
 *   │   │   └── loading.tsx  <- Shows while book details load
 *   │   └── loading.tsx
 *   └── loading.tsx  <- Shows while layout loads
 */

// Example loading.tsx for dashboard:
/*
import { DashboardSkeleton } from "@/components/ui/SkeletonLoader";

export default function Loading() {
  return <DashboardSkeleton />;
}
*/

// ============================================================================
// 2. COMPONENT-LEVEL LOADING (For data fetching within pages)
// ============================================================================

/**
 * Use useLoading hook for components that fetch data
 */

import { useLoading, PageLoadingState } from "@/hooks/useLoading";
import { BookDetailSkeleton } from "@/components/ui/SkeletonLoader";

export function BookDetailsPage() {
  const { isLoading, error, withLoading } = useLoading();
  const [bookData, setBookData] = React.useState(null);

  const loadBook = async () => {
    await withLoading(async () => {
      const response = await fetch(`/api/books/123`);
      const data = await response.json();
      setBookData(data);
    });
  };

  React.useEffect(() => {
    loadBook();
  }, []);

  return (
    <PageLoadingState
      isLoading={isLoading}
      error={error}
      skeleton={<BookDetailSkeleton />}
    >
      {/* Your book details content here */}
    </PageLoadingState>
  );
}

// ============================================================================
// 3. SUSPENSE-BASED LOADING (For async components)
// ============================================================================

/**
 * Use Suspense with LoadingWrapper for async components
 */

import { LoadingWrapper } from "@/components/ui/LoadingWrapper";

export function BooksListPage() {
  return (
    <LoadingWrapper type="book-grid">
      <BooksList />
    </LoadingWrapper>
  );
}

async function BooksList() {
  // This component will show skeleton while fetching
  const books = await fetchBooks();
  return (
    <div className="row g-3">
      {books.map((book) => (
        <div key={book.id} className="col-md-6 col-lg-4">
          <BookCard book={book} />
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// 4. AVAILABLE SKELETON COMPONENTS
// ============================================================================

/**
 * SkeletonLoader()
 * - Default page skeleton with title, stat cards, and table
 * - Use for general purpose pages
 * 
 * BookCardSkeleton()
 * - Single book card skeleton (cover image + title/author)
 * - Use when displaying book listings
 * 
 * BookDetailSkeleton()
 * - Complete book detail page skeleton
 * - Use for book detail pages
 * 
 * DashboardSkeleton()
 * - Dashboard with stat cards, charts, and lists
 * - Use for dashboard pages
 * 
 * TableSkeleton({ rows = 5 })
 * - Table with customizable row count
 * - Use for table-based pages
 * 
 * PageLoading({ type })
 * - Direct function to render loading state
 * - Types: "default", "dashboard", "table", "book-grid"
 */

// ============================================================================
// 5. SKELETON CSS ANIMATION
// ============================================================================

/**
 * The skeleton.css file provides:
 * - Smooth shimmer animation (1.5s loop)
 * - Responsive design
 * - Accessibility support (prefers-reduced-motion)
 * - Dark mode support
 * 
 * Key CSS Classes:
 * .skeleton - Base skeleton element
 * .skeleton-h3/h5/h6 - Heading height variants
 * .skeleton-text - Regular text height
 * .skeleton-text-sm - Small text height
 * .skeleton-image - Image placeholder
 * .skeleton-card - Card container skeleton
 * .skeleton-pulse - Alternative pulse animation
 * .spinner - Loading spinner (not shimmer)
 */

// ============================================================================
// 6. BEST PRACTICES
// ============================================================================

/**
 * DO:
 * ✓ Use loading.tsx files for automatic page loading
 * ✓ Match skeleton structure to your actual content
 * ✓ Use appropriate skeleton types (BookDetailSkeleton for details, etc)
 * ✓ Consider data fetching patterns when designing skeletons
 * ✓ Test loading states on slow networks
 * 
 * DON'T:
 * ✗ Show skeleton for too long (cache/optimize API calls)
 * ✗ Mix different skeleton styles on same page
 * ✗ Ignore mobile responsiveness in skeletons
 * ✗ Use skeleton without proper aria-hidden attribute
 * ✗ Show skeleton after content already loaded
 */

// ============================================================================
// 7. STYLING CUSTOMIZATION
// ============================================================================

/**
 * Override skeleton colors by updating CSS variables in globals.css:
 * 
 * .skeleton {
 *   --skeleton-bg-start: #e9ecef;
 *   --skeleton-bg-end: #f5f7fa;
 * }
 */

// ============================================================================
// 8. PERFORMANCE CONSIDERATIONS
// ============================================================================

/**
 * Skeleton Loading improves perceived performance:
 * - Users see immediate visual feedback
 * - No white screen flash
 * - Better LCP (Largest Contentful Paint)
 * - Reduced CLS (Cumulative Layout Shift)
 * - Matches old website expectations
 */

export default {};
