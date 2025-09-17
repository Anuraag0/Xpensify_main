using ExpenseEaseAPI.DTO;

public class GroupedExpenseRequestDto
{
    public string RequestId { get; set; }
    public string SubmittedBy { get; set; }
    public string EmployeeName { get; set; }  // ✅ Just this
    public DateTime SubmissionDate { get; set; }
    public decimal TotalAmount { get; set; }
    public List<ExpenseWithProofDto> Expenses { get; set; }
    public List<string> StatusSummary { get; set; }
}
