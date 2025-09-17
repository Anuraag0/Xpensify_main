// api.js
import axios from 'axios';

// Consistent base URL with configuration options
const api = axios.create({
    baseURL: 'http://localhost:5240',
    headers: {
        'Content-Type': 'application/json'
    },
    timeout: 30000 // 30 second timeout
});

// Add response interceptor with improved error handling
api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        // Structured error logging
        const errorDetails = {
            url: error.config?.url,
            method: error.config?.method,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
        };
        
        console.error('API Error:', errorDetails);

        // Handle specific error cases
        if (error.code === 'ECONNABORTED') {
            return Promise.reject(new Error('Request timed out. Please try again.'));
        }
        
        if (!error.response) {
            return Promise.reject(new Error('Network error. Please check your connection.'));
        }

        // Handle authentication errors
        if (error.response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login?session=expired';
            return Promise.reject(new Error('Your session has expired. Please login again.'));
        }

        const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
        return Promise.reject(new Error(errorMessage));
    }
);

// Auth API endpoints
export const authApi = {
    login: (credentials) => api.post('/api/auth/login', credentials),
    register: (userData) => api.post('/api/auth/register', userData),
    forgotPassword: (email) => api.post('/api/auth/forgot-password', { email }),
    validateResetToken: (email, token) => api.post('/api/auth/validate-reset-token', { email, token }),
    resetPassword: (email, token, newPassword) => api.post('/api/auth/reset-password', { email, token, newPassword }),
    // Finance registration endpoints
    getFinanceRequests: () => api.get('/api/auth/finance-requests'),
    processFinanceRequest: (id, action) => api.put(`/api/auth/finance-request/${id}`, action)
};

// Helper function to get full URL for assets
export const getFullUrl = (path) => {
    if (!path) return '';
    return path.startsWith('http') ? path : `${api.defaults.baseURL}${path}`;
};

// Expense API endpoints with consistent error handling
export const expenseApi = {
    // Get grouped expense requests
    getGroupedRequests: () => api.get('/api/Expense/grouped-requests'),
    
    // Update expense status
    updateExpenseStatus: (expenseId, status, comment, managerId) => 
        api.put(`/api/Expense/update-status/${expenseId}`, { status, comment, managerId }),
    
    // Submit expense with proof
    submitExpense: (formData) => 
        api.post('/api/Expense/submit-batch', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        }),
    
    // Get user's responses
    getMyResponses: (userId) => api.get(`/api/Expense/grouped-by-request/${userId}`),
    
    // Get manager requests - fixed inconsistent URL
    getManagerRequests: (managerId) =>
        api.get(`/api/Expense/manager/${managerId}`),
    
    // Get finance-ready expenses
    getFinanceReady: () => api.get('/api/Expense/finance-ready'),
    
    // Delete expenses in bulk
    deleteBulk: (expenseIds) => api.post('/api/Expense/delete-bulk', { expenseIds }),
    
    // Get expenses by user ID
    getUserExpenses: (userId) => api.get(`/api/Expense/user/${userId}`),
    
    // Get my requests
    getMyRequests: (userId) => api.get(`/api/Expense/my-requests/${userId}`),
    
    // Process finance payment
    processFinancePayment: (requestId, data) => 
        api.put(`/api/Expense/process-payment/${requestId}`, data),
        
    // Get all processed payments
    getProcessedPayments: () => api.get('/api/Expense/processed-payments'),
    
    // Get manager history (approved/rejected by this manager)
    getManagerHistory: (managerId) => api.get(`/api/Expense/manager-history/${managerId}`),
    
    // Get all approved expenses
    getApprovedExpenses: () => api.get('/api/Expense/approved-expenses'),
    
    // Get all rejected expenses
    getRejectedExpenses: () => api.get('/api/Expense/rejected-expenses'),
    
    // Get all managers for dropdown selection
    getManagers: () => api.get('/api/Expense/managers'),
    
    // Get grouped requests for history processing
    getGroupedRequests: () => api.get('/api/Expense/grouped-requests')
};

export default api;