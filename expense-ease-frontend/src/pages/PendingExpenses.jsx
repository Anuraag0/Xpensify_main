//PendingExpenses.jsx
import React, { useState, useEffect } from 'react';
import SkeletonLoader from '../components/SkeletonLoader';
import { useToast } from '../context/ToastContext';
import { expenseApi } from '../config/api';
import ManagerRequests from '../components/ManagerRequests';
import Layout from '../components/Layout';

const PendingExpenses = () => {
  return (
    <Layout>
      <div className="container-fluid py-4">
        <h4 className="text-primary mb-4">Pending Expense Requests</h4>
        <ManagerRequests />
      </div>
    </Layout>
  );
};

export default PendingExpenses;
