namespace ExpenseEaseAPI.Models
{
    public class ExpenseSubmission
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public decimal Amount { get; set; }
        public string? Category { get; set; }
        public string? Description { get; set; }
        public string? ReceiptUrl { get; set; }
    }
}
