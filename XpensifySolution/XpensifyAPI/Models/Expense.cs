namespace ExpenseEaseAPI.Models
{
    public class Expense
{
    public int Id { get; set; }
    public int UserId { get; set; }

    // ✅ New field to group multiple expenses under one submission
    public string RequestId { get; set; }
    
    // ✅ New field to track which manager should review the expense
    public int? ManagerId { get; set; }

    // Navigation Property
    public User User { get; set; }
    
    // Navigation Property for manager
    public User Manager { get; set; }

    public decimal Amount { get; set; }
    public string Category { get; set; }
    public string Description { get; set; }
    public DateTime Date { get; set; }
    public string Status { get; set; }
    public string ManagerComment { get; set; }
    public string ReceiptUrl { get; set; }

    public bool ReadyForFinance { get; set; } = false;

}
}