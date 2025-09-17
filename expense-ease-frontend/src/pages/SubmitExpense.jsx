//SubmitExpense.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { expenseApi } from '../config/api';
import { useToast } from '../context/ToastContext';
import Layout from '../components/Layout';

const SubmitExpense = () => {
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [proof, setProof] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [user, setUser] = useState(null);
  const [managers, setManagers] = useState([]);
  const [selectedManager, setSelectedManager] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);

  const navigate = useNavigate();
  const { addToast } = useToast();

  // Check user authentication on component mount and fetch managers
  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem("user");
      if (!storedUser) {
        addToast ? addToast("User ID not found. Please login again.", "error") : alert("User ID not found. Please login again.");
        navigate("/login");
        return;
      }
      
      try {
        const parsedUser = JSON.parse(storedUser);
        if (!parsedUser.id) {
          throw new Error("Invalid user data");
        }
        setUser(parsedUser);
      } catch (error) {
        console.error("Error parsing user data:", error);
        localStorage.removeItem("user");
        addToast ? addToast("Authentication error. Please login again.", "error") : alert("Authentication error. Please login again.");
        navigate("/login");
      }
    };
    
    checkAuth();
    fetchManagers();
  }, [navigate, addToast]);

  // Generate AI description when category changes
  useEffect(() => {
    if (category && category !== 'Other') {
      generateAIDescription(category);
    }
  }, [category]);

  // AI-powered description generator
  const generateAIDescription = async (selectedCategory) => {
    try {
      setIsGeneratingDescription(true);
      
      // WARNING: API keys should not be hardcoded in production applications
      // This is only for demonstration purposes
      const apiKey = process.env.OPENAI_API_KEY;
//
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: "You are a helpful assistant that generates concise, professional expense descriptions. Respond with only the description text, no extra comments or formatting."
            },
            {
              role: "user",
              content: `Generate a short, professional description for an expense in the category "${selectedCategory}". Keep it under 10 words.`
            }
          ],
          max_tokens: 50,
          temperature: 0.7
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          }
        }
      );
      
      // Extract the generated description from response
      const generatedDescription = response.data.choices[0].message.content.trim();
      setDescription(generatedDescription);
    } catch (error) {
      console.error("Error generating AI description:", error);
      
      // Handle rate limiting errors more gracefully
      if (error.response && error.response.status === 429) {
        console.log("Rate limit exceeded, using fallback descriptions");
        
        // Use fallback descriptions based on category
        const fallbackDescriptions = {
          "Travel": "Business travel to client location",
          "Meals": "Business lunch with team members",
          "Accommodation": "Hotel stay during business trip",
          "Office Supplies": "Purchase of office stationery",
          "Client Entertainment": "Client dinner meeting",
          "Communication": "Monthly phone bill for business use",
          "Training": "Professional development workshop",
          "Medical": "Medical expenses during business travel",
          "Other": "Business-related expense"
        };
        
        // Set a fallback description based on the category
        setDescription(fallbackDescriptions[selectedCategory] || `${selectedCategory} expense`);
      }
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  // Fetch all managers for the dropdown
  const fetchManagers = async () => {
    try {
      setIsLoading(true);
      const response = await expenseApi.getManagers();
      setManagers(response.data);
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching managers:", error);
      addToast ? addToast("Failed to load managers. Please try again.", "error") : alert("Failed to load managers. Please try again.");
      setIsLoading(false);
    }
  };

  // Format date from YYYY-MM-DD to DD/MM/YYYY
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`.toUpperCase();
  };

  const handleAddExpense = () => {
    if (!date || !category || !amount) {
      addToast ? 
        addToast('Please fill in all required fields (Date, Category, Amount).', "warning") : 
        alert('Please fill in all required fields (Date, Category, Amount).');
      return;
    }

    // Handle custom category
    let finalCategory = category;
    if (category === 'Other' && customCategory.trim()) {
      finalCategory = customCategory.trim();
    }

    const newExpense = {
      date,
      category: finalCategory,
      amount: parseFloat(amount),
      description,
      proof,
      displayDate: formatDateForDisplay(date) // Store formatted date for display
    };
    const updatedExpenses = [...expenses, newExpense];
    setExpenses(updatedExpenses);
    setTotalAmount(totalAmount + newExpense.amount);
    setDate('');
    setCategory('');
    setCustomCategory('');
    setAmount('');
    setDescription('');
    setProof(null);
  };

  const handleRemove = (index) => {
    const refund = expenses[index].amount;
    const updated = expenses.filter((_, i) => i !== index);
    setExpenses(updated);
    setTotalAmount(totalAmount - refund);
  };

  const handleSubmit = async (status) => {
    const userId = user?.id;
    if (!userId) {
      addToast ? addToast("User ID not found. Please login again.", "error") : alert("User ID not found. Please login again.");
      return;
    }

    if (status === 'Submitted' && !selectedManager) {
      addToast ? addToast("Please select a manager before submitting.", "warning") : alert("Please select a manager before submitting.");
      return;
    }

    try {
      // Create a single FormData object for all expenses
      const formData = new FormData();
      formData.append("userId", userId.toString());
      formData.append("status", status);
      
      // Add the selected manager ID if it exists
      if (selectedManager) {
        formData.append("managerId", selectedManager);
      }
      
      // Convert expenses array to JSON string
      const expensesData = expenses.map(e => ({
        Date: e.date,
        Category: e.category,
        Amount: e.amount,
        Description: e.description,
        Status: status
      }));
      
      formData.append("expensesJson", JSON.stringify(expensesData));
      
      // Add proofs as separate files
      expenses.forEach((e, index) => {
        if (e.proof) {
          formData.append("proofs", e.proof);
        }
      });

      // Single API call with all expenses
      await expenseApi.submitExpense(formData);
      
      addToast ? 
        addToast(`${status === 'Draft' ? 'Saved' : 'Submitted'} successfully!`, "success") : 
        alert(`${status === 'Draft' ? 'Saved' : 'Submitted'} successfully!`);
      
      navigate("/dashboard");
    } catch (err) {
      console.error("Error during submission:", err);
      addToast ? 
        addToast(err.message || "Submission failed. Please try again.", "error") : 
        alert(err.message || "Submission failed. Please try again.");
    }
  };

  return (
    <Layout>
      <div className="container mt-4">
      <h2 className="mb-3">Submit Expense Request</h2>
      <div className="row">
        <div className="col-md-5">
          <div className="card p-3">
            <h5>Add Expense Item</h5>
            <label>Date <span className="text-danger">*</span></label>
            <input type="date" className="form-control mb-2" value={date} onChange={(e) => setDate(e.target.value)} required />
            <label>Category <span className="text-danger">*</span></label>
            <select className="form-control mb-2" value={category} onChange={(e) => setCategory(e.target.value)} required>
              <option value="">Select a category</option>
              <option value="Travel">Travel</option>
              <option value="Meals">Meals</option>
              <option value="Accommodation">Accommodation</option>
              <option value="Office Supplies">Office Supplies</option>
              <option value="Client Entertainment">Client Entertainment</option>
              <option value="Communication">Communication</option>
              <option value="Training">Training</option>
              <option value="Medical">Medical</option>
              <option value="Other">Other (specify)</option>
            </select>
            {category === 'Other' && (
              <div className="mb-2">
                <input 
                  type="text" 
                  className="form-control" 
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter custom category"
                  required
                />
              </div>
            )}
            <label>Amount <span className="text-danger">*</span></label>
            <div className="input-group mb-2">
              <span className="input-group-text">₹</span>
              <input type="number" className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <label>Description <span className="text-muted">(optional)</span></label>
            <div className="position-relative">
              <textarea 
                className="form-control mb-2" 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                placeholder="Enter additional details if needed"
                style={isGeneratingDescription ? { backgroundColor: "#f8f9fa" } : {}}
                disabled={isGeneratingDescription}
              />
              {isGeneratingDescription && (
                <div className="position-absolute top-0 end-0 p-2">
                  <div className="spinner-border spinner-border-sm text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              )}
              {category && !isGeneratingDescription && (
                <div className="d-flex justify-content-end">
                  <button 
                    className="btn btn-sm btn-outline-secondary mt-1" 
                    onClick={() => generateAIDescription(category)}
                    type="button"
                  >
                    <small>Regenerate AI suggestion</small>
                  </button>
                </div>
              )}
            </div>
            <label>Receipt (Proof Document) <span className="text-danger">*</span></label>
            <input 
              type="file" 
              className="form-control mb-1" 
              onChange={(e) => setProof(e.target.files[0])} 
              accept=".pdf,.jpg,.jpeg,.png"
              required 
            />
            <small className="text-muted mb-3 d-block">Accepted file types: PDF, JPEG, JPG, PNG</small>
            <button className="btn btn-outline-primary w-100" onClick={handleAddExpense}>Add</button>
          </div>
        </div>

        <div className="col-md-7">
          <div className="card p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5>Expense Summary</h5>
              <h6>Total: <strong>₹{totalAmount.toLocaleString('en-IN')}</strong></h6>
            </div>
            <table className="table table-bordered">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Proof</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp, index) => (
                  <tr key={index}>
                    <td>{exp.displayDate || formatDateForDisplay(exp.date)}</td>
                    <td>{exp.category}</td>
                    <td>{exp.description || <em className="text-muted">Not provided</em>}</td>
                    <td>₹{exp.amount.toLocaleString('en-IN')}</td>
                    <td>
                      {exp.proof ? (
                        <span className="text-truncate d-inline-block" style={{ maxWidth: '100px' }} title={exp.proof.name}>
                          📎 {exp.proof.name}
                        </span>
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td><button className="btn btn-sm btn-danger" onClick={() => handleRemove(index)}>🗑️</button></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Manager Selection Dropdown moved below the table */}
            {expenses.length > 0 && (
              <div className="mb-3 mt-4">
                <label htmlFor="managerSelect" className="form-label">Select Your Manager <span className="text-danger">*</span></label>
                <select 
                  id="managerSelect"
                  className="form-control" 
                  value={selectedManager} 
                  onChange={(e) => setSelectedManager(e.target.value)}
                  disabled={isLoading}
                  required
                >
                  <option value="">-- Select a manager --</option>
                  {managers.map(manager => (
                    <option key={manager.id} value={manager.id}>{manager.name}</option>
                  ))}
                </select>
                <small className="text-muted">Your expense request will be sent to the selected manager for approval.</small>
              </div>
            )}

            <div className="d-flex justify-content-end gap-2 mt-3">
              <button className="btn btn-outline-secondary" onClick={() => handleSubmit('Draft')}>Save as Draft</button>
              <button 
                className="btn btn-primary" 
                onClick={() => handleSubmit('Submitted')}
                disabled={!expenses.length || (expenses.length > 0 && !selectedManager)}
              >
                Submit Request
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    </Layout>
  );
};

export default SubmitExpense;
