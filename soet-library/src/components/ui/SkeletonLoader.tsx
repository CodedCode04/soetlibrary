export default function GlobalSkeleton() {
  return (
    <div id="global-skeleton-loader" className="container mt-4 mb-5 pb-5">
      {/* Header Skeleton */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="placeholder-glow w-50 m-0">
          <span className="placeholder col-6 rounded" style={{ height: "38px", backgroundColor: "#e9ecef" }}></span>
        </h2>
        <div className="placeholder-glow w-25 d-none d-md-block">
          <span className="placeholder col-12 rounded" style={{ height: "38px", backgroundColor: "#e9ecef" }}></span>
        </div>
      </div>

      {/* Action Cards / Dashboard Summary Structure */}
      <div className="row mb-4 g-3 placeholder-glow">
        {[1, 2, 3, 4].map((i) => (
          <div className="col-6 col-md-3" key={i}>
            <div className="card border-0 shadow-sm">
              <div className="card-body py-4">
                <span className="placeholder col-8 rounded mb-2" style={{ height: "24px", backgroundColor: "#e9ecef" }}></span>
                <br />
                <span className="placeholder col-4 rounded" style={{ height: "32px", backgroundColor: "#e9ecef" }}></span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Area (Table/List) Structure */}
      <div className="card shadow-sm border-0 placeholder-glow">
        <div className="card-header bg-white py-3 border-bottom">
          <span className="placeholder col-3 rounded" style={{ height: "24px", backgroundColor: "#e9ecef" }}></span>
        </div>
        <div className="card-body p-0 pb-3">
          {[1, 2, 3, 4].map((i) => (
            <div className="p-3 border-bottom" key={i}>
              <span className="placeholder col-12 rounded" style={{ height: "38px", backgroundColor: "#f8f9fa" }}></span>
            </div>
          ))}
          <div className="p-3">
            <span className="placeholder col-12 rounded" style={{ height: "38px", backgroundColor: "#f8f9fa" }}></span>
          </div>
        </div>
      </div>
    </div>
  );
}

export const SkeletonLoader = GlobalSkeleton;
export const DashboardSkeleton = GlobalSkeleton;
export const TableSkeleton = GlobalSkeleton;
export const BookCardSkeleton = GlobalSkeleton;
export const BookDetailSkeleton = GlobalSkeleton;

