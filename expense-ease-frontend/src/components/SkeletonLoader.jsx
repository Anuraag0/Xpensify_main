//SkeletonLoader.jsx
import React from 'react';

const Skeleton = ({ width, height, className = "" }) => (
  <div
    className={`skeleton-loading ${className}`}
    style={{
      width,
      height,
      backgroundColor: '#e9ecef',
      borderRadius: '4px',
      animation: 'skeleton-loading 1s infinite alternate'
    }}
  />
);

export const CardSkeleton = () => (
  <div className="card border-0 shadow-sm mb-4">
    <div className="card-body">
      <Skeleton width="60%" height="24px" className="mb-3" />
      <Skeleton width="40%" height="18px" className="mb-4" />
      <div className="row">
        <div className="col-md-4 mb-3">
          <Skeleton width="100%" height="100px" />
        </div>
        <div className="col-md-4 mb-3">
          <Skeleton width="100%" height="100px" />
        </div>
        <div className="col-md-4 mb-3">
          <Skeleton width="100%" height="100px" />
        </div>
      </div>
    </div>
  </div>
);

export const TableRowSkeleton = ({ columns = 5 }) => (
  <tr>
    {[...Array(columns)].map((_, i) => (
      <td key={i} className="py-3">
        <Skeleton width={i === 0 ? "60%" : "80%"} height="20px" />
      </td>
    ))}
  </tr>
);

export const TableSkeleton = ({ rows = 5, columns = 5 }) => (
  <div className="table-responsive">
    <table className="table table-hover align-middle mb-0">
      <thead className="table-light">
        <tr>
          {[...Array(columns)].map((_, i) => (
            <th key={i}>
              <Skeleton width="80%" height="24px" />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[...Array(rows)].map((_, i) => (
          <TableRowSkeleton key={i} columns={columns} />
        ))}
      </tbody>
    </table>
  </div>
);

const SkeletonLoader = {
  Card: CardSkeleton,
  TableRow: TableRowSkeleton,
  Table: TableSkeleton
};

export default SkeletonLoader;