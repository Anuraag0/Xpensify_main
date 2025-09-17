namespace ExpenseEaseAPI.Models
{
    public class ManagerAssignment
    {
        public int Id { get; set; }
        public string RequestId { get; set; } // Links to the RequestId in Expense
        public int ManagerId { get; set; } // Manager who is assigned to review this request
        public int EmployeeId { get; set; } // Employee who submitted the request
        public DateTime AssignmentDate { get; set; }
        
        // Navigation properties
        public User Manager { get; set; }
        public User Employee { get; set; }
    }
}