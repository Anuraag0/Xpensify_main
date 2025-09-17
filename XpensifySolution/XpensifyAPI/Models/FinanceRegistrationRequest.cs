namespace ExpenseEaseAPI.Models
{
    public class FinanceRegistrationRequest
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Email { get; set; }
        public string Password { get; set; } // This will store the hashed password
        public DateTime RequestDate { get; set; }
        public string Status { get; set; } // Pending, Approved, Rejected
        public int? ApproverId { get; set; } // ID of the finance user who approved/rejected the request
        public string? ApproverComment { get; set; }
        public DateTime? ActionDate { get; set; }
        
        // Navigation property - making it nullable to match the ApproverId behavior
        public User? Approver { get; set; }
    }
}