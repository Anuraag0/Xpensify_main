import React from 'react';
import Layout from '../components/Layout';

const ManagerHistory = () => {
  return (
    <Layout>
      <div className="container-fluid px-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0 text-gray-800">Manager History</h1>
      </div>
      
      <div className="card">
        <div className="card-body">
          <h5>Manager Review History</h5>
          <p>This page will show the history of expenses you've reviewed as a manager.</p>
          <p className="text-muted">Feature coming soon...</p>
        </div>
      </div>
    </div>
  </Layout>
  );
};

export default ManagerHistory;