using Microsoft.AspNetCore.Mvc;
using ExpenseEaseAPI.Data;
using ExpenseEaseAPI.Models;
using ExpenseEaseAPI.DTO;
using Newtonsoft.Json;
using System.IO;

namespace ExpenseEaseAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ExpenseController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _env;
        private readonly Services.EmailService _emailService;
        private readonly Services.NotificationService _notificationService;

        public ExpenseController(AppDbContext context, IWebHostEnvironment env, 
                                Services.EmailService emailService,
                                Services.NotificationService notificationService)
        {
            _context = context;
            _env = env;
            _emailService = emailService;
            _notificationService = notificationService;
        }

        [HttpPost("submit-batch-with-proof")]
        public async Task<IActionResult> SubmitBatchWithProof()
        {
            var form = await Request.ReadFormAsync();

            var userIdStr = form["UserId"].ToString();
            var expensesJson = form["Expenses"].ToString();

            if (string.IsNullOrEmpty(userIdStr) || string.IsNullOrEmpty(expensesJson))
            {
                return BadRequest("UserId or Expenses data is missing.");
            }

            if (!int.TryParse(userIdStr, out var userId))
            {
                return BadRequest("Invalid UserId.");
            }

            List<ExpenseWithProofDto> expenses;
            try
            {
                expenses = JsonConvert.DeserializeObject<List<ExpenseWithProofDto>>(expensesJson);
            }
            catch
            {
                return BadRequest("Could not parse expense list.");
            }

            for (int i = 0; i < expenses.Count; i++)
            {
                var proofFile = form.Files.FirstOrDefault(f => f.Name == $"Proof_{i}");
                if (proofFile != null)
                {
                    expenses[i].Proof = proofFile;
                }
            }

            foreach (var expense in expenses)
            {
                var newExpense = new Expense
                {
                    UserId = userId,
                    Date = expense.Date,
                    Category = expense.Category,
                    Amount = expense.Amount,
                    Description = expense.Description,
                    Status = "Pending"
                };

                if (expense.Proof != null)
                {
                    var fileName = Guid.NewGuid().ToString() + Path.GetExtension(expense.Proof.FileName);
                    var folderPath = Path.Combine(_env.WebRootPath ?? "wwwroot", "receipts");
                    if (!Directory.Exists(folderPath)) Directory.CreateDirectory(folderPath);
                    var filePath = Path.Combine(folderPath, fileName);

                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await expense.Proof.CopyToAsync(stream);
                    }

                    newExpense.ReceiptUrl = "/receipts/" + fileName;
                }

                _context.Expenses.Add(newExpense);
            }

            await _context.SaveChangesAsync();

            return Ok("Expenses submitted successfully.");
        }

        [HttpPost("submit-batch")]
        public async Task<IActionResult> SubmitBatchExpenses(
            [FromForm] string userId,
            [FromForm] string status,
            [FromForm] string expensesJson,
            [FromForm] string? managerId = null,
            [FromForm] List<IFormFile>? proofs = null)
        {
            try
            {
                if (string.IsNullOrEmpty(userId))
                    return BadRequest(new { message = "UserId is required." });

                if (string.IsNullOrEmpty(expensesJson))
                    return BadRequest(new { message = "ExpensesJson is required." });

                if (!int.TryParse(userId, out var parsedUserId))
                    return BadRequest(new { message = "Invalid UserId format. Must be an integer." });

                int? parsedManagerId = null;
                if (!string.IsNullOrEmpty(managerId) && int.TryParse(managerId, out var tempManagerId))
                {
                    parsedManagerId = tempManagerId;
                }

                // Configure JSON settings for better deserialization
                var jsonSettings = new JsonSerializerSettings
                {
                    DateTimeZoneHandling = DateTimeZoneHandling.Utc,
                    DateParseHandling = DateParseHandling.DateTime,
                    NullValueHandling = NullValueHandling.Ignore,
                    Error = (sender, args) => {
                        args.ErrorContext.Handled = true;
                    }
                };

                List<dynamic> expensesRaw;
                try
                {
                    // First deserialize as dynamic to avoid strict property mapping
                    expensesRaw = JsonConvert.DeserializeObject<List<dynamic>>(expensesJson, jsonSettings);
                    if (expensesRaw == null || expensesRaw.Count == 0)
                        return BadRequest(new { message = "No expenses provided or invalid JSON format." });
                }
                catch (Exception ex)
                {
                    return BadRequest(new 
                    { 
                        message = "Failed to parse expenses JSON.",
                        error = ex.Message,
                        expensesJson = expensesJson
                    });
                }

                var requestId = Guid.NewGuid().ToString();
                var uploadsFolder = Path.Combine(_env.WebRootPath ?? "wwwroot", "uploads");
                
                if (!Directory.Exists(uploadsFolder))
                    Directory.CreateDirectory(uploadsFolder);

                var savedExpenses = new List<Expense>();

                for (int i = 0; i < expensesRaw.Count; i++)
                {
                    var rawItem = expensesRaw[i];
                    string? receiptUrl = null;

                    // Extract values safely with explicit conversion
                    DateTime date;
                    try 
                    {
                        date = rawItem.Date != null ? 
                            DateTime.Parse(rawItem.Date.ToString()) : 
                            DateTime.UtcNow;
                    }
                    catch
                    {
                        date = DateTime.UtcNow;
                    }

                    string category = rawItem.Category?.ToString() ?? "Uncategorized";
                    decimal amount = 0;
                    try
                    {
                        amount = rawItem.Amount != null ? 
                            Convert.ToDecimal(rawItem.Amount) : 0;
                    }
                    catch
                    {
                        amount = 0;
                    }

                    string description = rawItem.Description?.ToString() ?? "";
                    string itemStatus = rawItem.Status?.ToString() ?? status ?? "Pending";

                    // Try to get receiptUrl if available
                    try
                    {
                        if (rawItem.ReceiptUrl != null)
                        {
                            receiptUrl = rawItem.ReceiptUrl.ToString();
                        }
                    }
                    catch
                    {
                        // Continue without receipt URL
                    }

                    // Handle proofs if provided
                    IFormFile? proof = (proofs != null && i < proofs.Count) ? proofs[i] : null;
                    if (proof != null)
                    {
                        var uniqueFileName = Guid.NewGuid() + Path.GetExtension(proof.FileName);
                        var filePath = Path.Combine(uploadsFolder, uniqueFileName);

                        using (var stream = new FileStream(filePath, FileMode.Create))
                        {
                            await proof.CopyToAsync(stream);
                        }

                        receiptUrl = $"/uploads/{uniqueFileName}";
                    }

                    var expense = new Expense
                    {
                        UserId = parsedUserId,
                        ManagerId = parsedManagerId, // Keep this for backward compatibility
                        Date = date,
                        Category = category,
                        Amount = amount,
                        Description = description,
                        Status = itemStatus,
                        ReceiptUrl = receiptUrl,
                        RequestId = requestId,
                        ManagerComment = ""
                    };

                    savedExpenses.Add(expense);
                }

                _context.Expenses.AddRange(savedExpenses);
                
                // Remove the manager assignment creation since the table doesn't exist yet
                // Just rely on the ManagerId field we've already set in each expense
                
                await _context.SaveChangesAsync();

                return Ok(new 
                { 
                    message = "Batch of expenses submitted successfully.", 
                    requestId = requestId,
                    count = savedExpenses.Count
                });
            }
            catch (Exception ex)
            {
                // Log the exception details
                Console.WriteLine($"Error in SubmitBatchExpenses: {ex.Message}");
                Console.WriteLine($"StackTrace: {ex.StackTrace}");
                
                // Return a meaningful error response
                return StatusCode(500, new 
                { 
                    message = "An error occurred while processing the expense submission.",
                    error = ex.Message,
                    stackTrace = ex.StackTrace
                });
            }
        }

        [HttpGet("user/{userId}")]
        public IActionResult GetExpensesByUser(int userId)
        {
            try
            {
                var expenses = _context.Expenses
                    .Where(e => e.UserId == userId)
                    .Select(e => new {
                        Id = e.Id,
                        UserId = e.UserId,
                        Amount = e.Amount,
                        Category = e.Category,
                        Description = e.Description,
                        Date = e.Date,
                        Status = e.Status,
                        ManagerComment = e.ManagerComment,
                        ReceiptUrl = e.ReceiptUrl,
                        ReadyForFinance = e.ReadyForFinance,
                        RequestId = e.RequestId
                        // Deliberately omit ManagerId to avoid issues with existing data
                    })
                    .ToList();
                
                return Ok(expenses);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in GetExpensesByUser: {ex.Message}");
                Console.WriteLine($"StackTrace: {ex.StackTrace}");
                return StatusCode(500, new { 
                    message = "An error occurred while retrieving expenses.",
                    error = ex.Message
                });
            }
        }

        [HttpGet("pending/grouped")]
        public IActionResult GetGroupedPendingRequests()
        {
            var groupedRequests = _context.Expenses
                .Where(e => e.Status == "Pending")
                .GroupBy(e => e.RequestId)
                .Select(group => new
                {
                    RequestId = group.Key,
                    UserId = group.First().UserId,
                    SubmissionDate = group.Max(e => e.Date),
                    TotalAmount = group.Sum(e => e.Amount),
                    ExpenseCount = group.Count()
                })
                .ToList();

            var result = groupedRequests
                .Select(gr =>
                {
                    var user = _context.Users.FirstOrDefault(u => u.Id == gr.UserId);
                    return new
                    {
                        gr.RequestId,
                        gr.UserId,
                        UserName = user != null ? user.Name : "Unknown",
                        gr.SubmissionDate,
                        gr.TotalAmount,
                        gr.ExpenseCount
                    };
                })
                .ToList();

            return Ok(result);
        }

        [HttpPut("update-status/{id}")]
        public IActionResult UpdateExpenseStatus(int id, [FromBody] ExpenseStatusUpdate model)
        {
            try 
            {
                var expense = _context.Expenses.FirstOrDefault(e => e.Id == id);
                if (expense == null) return NotFound("Expense not found.");
                
                // Retrieve the manager information (who is making the approval/rejection)
                var managerId = model.ManagerId;
                var manager = _context.Users.FirstOrDefault(u => u.Id == managerId && u.Role == "Manager");
                if (manager == null) return BadRequest("Manager not found or not authorized.");
                
                // Verify this expense is assigned to this manager
                if (expense.ManagerId != managerId) 
                {
                    return BadRequest("You are not authorized to approve/reject this expense. This expense is assigned to a different manager.");
                }

                // Update the expense status
                expense.Status = model.Status;
                
                // Include manager name and timestamp in the comment
                string managerInfo = $"[{manager.Name} on {DateTime.Now.ToString("yyyy-MM-dd HH:mm")}] ";
                expense.ManagerComment = managerInfo + model.Comment;
                
                _context.SaveChanges();

                // Auto-progress to finance if all expenses in the request are approved
                var requestExpenses = _context.Expenses.Where(e => e.RequestId == expense.RequestId).ToList();
                bool allApproved = requestExpenses.All(e => e.Status == "Approved");

                if (allApproved)
                {
                    foreach (var e in requestExpenses)
                    {
                        e.ReadyForFinance = true;
                    }
                    _context.SaveChanges();
                }

                return Ok(new 
                {
                    message = "Expense status updated.",
                    updatedBy = manager.Name,
                    updatedAt = DateTime.Now
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in UpdateExpenseStatus: {ex.Message}");
                return StatusCode(500, new { 
                    message = "An error occurred while updating the expense status.",
                    error = ex.Message
                });
            }
        }

        [HttpGet("grouped-by-request/{userId}")]
        public IActionResult GetExpensesGroupedByRequest(int userId)
        {
            var grouped = _context.Expenses
                .Where(e => e.UserId == userId)
                .GroupBy(e => e.RequestId)
                .Select(g => new
                {
                    RequestId = g.Key,
                    SubmissionDate = g.Min(e => e.Date),
                    TotalAmount = g.Sum(e => e.Amount),
                    Status = g.Select(e => e.Status).Distinct().Count() == 1 ? g.First().Status : "Mixed",
                    Expenses = g.ToList()
                })
                .OrderByDescending(g => g.SubmissionDate)
                .ToList();

            return Ok(grouped);
        }

        [HttpGet("grouped-requests")]
        public IActionResult GetGroupedRequests()
        {
            var groupedRequests = _context.Expenses
                .Where(e => !string.IsNullOrEmpty(e.RequestId))
                .GroupBy(e => e.RequestId)
                .Select(group => new
                {
                    RequestId = group.Key,
                    SubmittedBy = group.First().UserId,
                    EmployeeName = _context.Users
                        .Where(u => u.Id == group.First().UserId)
                        .Select(u => u.Name)
                        .FirstOrDefault(),
                    SubmissionDate = group.Min(e => e.Date),
                    TotalAmount = group.Sum(e => e.Amount),
                    StatusSummary = group.Select(e => e.Status).Distinct(),
                    Expenses = group.ToList()
                })
                .ToList();

            return Ok(groupedRequests);
        }

        [HttpPost("delete-bulk")]
        public IActionResult DeleteBulk([FromBody] ExpenseDeleteRequest request)
        {
            if (request == null || request.ExpenseIds == null || !request.ExpenseIds.Any())
                return BadRequest("No expenses selected for deletion.");

            var expensesToDelete = _context.Expenses.Where(e => request.ExpenseIds.Contains(e.Id)).ToList();
            if (!expensesToDelete.Any())
                return NotFound("No matching expenses found.");

            _context.Expenses.RemoveRange(expensesToDelete);
            _context.SaveChanges();

            return Ok(new { message = "Expenses deleted successfully" });
        }

        [HttpGet("manager/{id}")]
        public IActionResult GetRequestsForManager(int id)
        {
            try
            {
                var manager = _context.Users.FirstOrDefault(u => u.Id == id && u.Role == "Manager");
                if (manager == null) return NotFound("Manager not found.");

                // Get expenses for the manager using the ManagerId field
                var groupedRequests = _context.Expenses
                    .Where(e => e.Status == "Submitted" && e.ManagerId == id)
                    .GroupBy(e => e.RequestId)
                    .Select(group => new
                    {
                        RequestId = group.Key,
                        UserId = group.First().UserId,
                        EmployeeName = _context.Users
                            .Where(u => u.Id == group.First().UserId)
                            .Select(u => u.Name)
                            .FirstOrDefault(),
                        SubmissionDate = group.Min(e => e.Date),
                        TotalAmount = group.Sum(e => e.Amount),
                        StatusSummary = group.Select(e => e.Status).Distinct(),
                        Expenses = group.ToList()
                    })
                    .ToList();

                return Ok(groupedRequests);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in GetRequestsForManager: {ex.Message}");
                return StatusCode(500, new {
                    message = "An error occurred while retrieving manager requests.",
                    error = ex.Message
                });
            }
        }

        [HttpGet("my-requests/{userId}")]
        public IActionResult GetMyRequests(int userId)
        {
            var requests = _context.Expenses
                .Where(e => e.UserId == userId && !string.IsNullOrEmpty(e.RequestId))
                .GroupBy(e => e.RequestId)
                .Select(group => new
                {
                    RequestId = group.Key,
                    SubmissionDate = group.Min(e => e.Date),
                    TotalAmount = group.Sum(e => e.Amount),
                    Status = group.Select(e => e.Status).Distinct().Count() == 1
                        ? group.First().Status
                        : "Mixed",
                    Expenses = group.ToList()
                })
                .OrderByDescending(r => r.SubmissionDate)
                .ToList();

            return Ok(requests);
        }

        [HttpGet("finance-ready")]
        public IActionResult GetFinanceReadyExpenses()
        {
            var financeReadyRequests = _context.Expenses
                .Where(e => e.ReadyForFinance && e.Status == "Approved")
                .GroupBy(e => e.RequestId)
                .Select(group => new
                {
                    RequestId = group.Key,
                    EmployeeId = group.First().UserId,
                    EmployeeName = _context.Users
                        .Where(u => u.Id == group.First().UserId)
                        .Select(u => u.Name)
                        .FirstOrDefault(),
                    SubmissionDate = group.Min(e => e.Date),
                    TotalAmount = group.Sum(e => e.Amount),
                    Expenses = group.ToList()
                })
                .ToList();

            return Ok(financeReadyRequests);
        }

        [HttpPut("process-payment/{requestId}")]
        public async Task<IActionResult> ProcessPayment(string requestId, [FromBody] PaymentProcessRequest model)
        {
            if (string.IsNullOrEmpty(requestId) || model == null || string.IsNullOrEmpty(model.Status))
            {
                return BadRequest(new { message = "Request ID and Status are required." });
            }

            try
            {
                var expenses = _context.Expenses.Where(e => e.RequestId == requestId).ToList();
                if (!expenses.Any())
                {
                    return NotFound(new { message = "No expenses found with the given request ID." });
                }

                // Get the employee who submitted the expense
                var userId = expenses.First().UserId;
                var employee = _context.Users.FirstOrDefault(u => u.Id == userId);
                
                if (employee == null)
                {
                    return NotFound(new { message = "Employee not found." });
                }
                
                // Calculate the total amount for the reimbursement
                decimal totalAmount = expenses.Sum(e => e.Amount);

                foreach (var expense in expenses)
                {
                    expense.Status = model.Status;
                    if (!string.IsNullOrEmpty(model.Comment))
                    {
                        expense.ManagerComment += $"\nFinance: {model.Comment}";
                    }
                    expense.ReadyForFinance = false; // Mark as processed
                }

                _context.SaveChanges();
                
                // Create an in-app notification for the employee
                await _notificationService.CreateExpenseNotification(employee, requestId, totalAmount, model.Status);

                // Send email notification and track success/failure
                bool emailSent = await _emailService.SendPaymentApprovalEmail(employee, requestId, totalAmount, model.Status);
                
                return Ok(new { 
                    message = $"Payment for request {requestId} has been {model.Status.ToLower()}.",
                    employeeName = employee.Name,
                    employeeEmail = employee.Email,
                    totalAmount = totalAmount,
                    emailSent = emailSent,
                    emailStatus = emailSent ? "Email notification sent successfully" : "Email notification could not be sent, but the payment status was updated"
                });
            }
            catch (Exception ex)
            {
                // Log the full exception details
                Console.WriteLine($"Error processing payment: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                
                return StatusCode(500, new {
                    message = "An error occurred while processing the payment.",
                    error = ex.Message
                });
            }
        }

        [HttpGet("processed-payments")]
        public IActionResult GetProcessedPayments()
        {
            var completedPayments = _context.Expenses
                .Where(e => e.Status == "Completed" || e.Status == "Rejected")
                .Where(e => !e.ReadyForFinance) // Only those processed by finance
                .GroupBy(e => e.RequestId)
                .Select(group => new
                {
                    RequestId = group.Key,
                    EmployeeId = group.First().UserId,
                    EmployeeName = _context.Users
                        .Where(u => u.Id == group.First().UserId)
                        .Select(u => u.Name)
                        .FirstOrDefault(),
                    ProcessingDate = group.Max(e => e.Date),
                    Status = group.First().Status,
                    TotalAmount = group.Sum(e => e.Amount),
                    Expenses = group.ToList()
                })
                .OrderByDescending(p => p.ProcessingDate)
                .ToList();

            return Ok(completedPayments);
        }

        [HttpGet("managers")]
        public IActionResult GetManagers()
        {
            try
            {
                var managers = _context.Users
                    .Where(u => u.Role == "Manager")
                    .Select(m => new { 
                        Id = m.Id, 
                        Name = m.Name 
                    })
                    .ToList();
                
                return Ok(managers);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error fetching managers: {ex.Message}");
                return StatusCode(500, new { 
                    message = "An error occurred while fetching managers.",
                    error = ex.Message
                });
            }
        }

        [HttpGet("manager-history/{managerId}")]
        public IActionResult GetManagerHistory(int managerId)
        {
            try
            {
                var managerHistory = _context.Expenses
                    .Where(e => e.ManagerId == managerId && (e.Status == "Approved" || e.Status == "Rejected"))
                    .GroupBy(e => e.RequestId)
                    .Select(group => new
                    {
                        RequestId = group.Key,
                        EmployeeId = group.First().UserId,
                        EmployeeName = _context.Users
                            .Where(u => u.Id == group.First().UserId)
                            .Select(u => u.Name)
                            .FirstOrDefault(),
                        ReviewDate = group.Max(e => e.Date),
                        Status = group.First().Status,
                        TotalAmount = group.Sum(e => e.Amount),
                        ApprovedCount = group.Count(e => e.Status == "Approved"),
                        RejectedCount = group.Count(e => e.Status == "Rejected"),
                        Expenses = group.ToList()
                    })
                    .OrderByDescending(h => h.ReviewDate)
                    .ToList();

                return Ok(managerHistory);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error fetching manager history: {ex.Message}");
                return StatusCode(500, new { 
                    message = "An error occurred while fetching manager history.",
                    error = ex.Message
                });
            }
        }

        [HttpGet("approved-expenses")]
        public IActionResult GetApprovedExpenses()
        {
            try
            {
                var approvedExpenses = _context.Expenses
                    .Where(e => e.Status == "Approved")
                    .GroupBy(e => e.RequestId)
                    .Select(group => new
                    {
                        RequestId = group.Key,
                        EmployeeId = group.First().UserId,
                        EmployeeName = _context.Users
                            .Where(u => u.Id == group.First().UserId)
                            .Select(u => u.Name)
                            .FirstOrDefault(),
                        ManagerId = group.First().ManagerId,
                        ManagerName = _context.Users
                            .Where(u => u.Id == group.First().ManagerId)
                            .Select(u => u.Name)
                            .FirstOrDefault(),
                        ApprovalDate = group.Max(e => e.Date),
                        TotalAmount = group.Sum(e => e.Amount),
                        ExpenseCount = group.Count(),
                        ReadyForFinance = group.All(e => e.ReadyForFinance),
                        Expenses = group.ToList()
                    })
                    .OrderByDescending(a => a.ApprovalDate)
                    .ToList();

                return Ok(approvedExpenses);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error fetching approved expenses: {ex.Message}");
                return StatusCode(500, new { 
                    message = "An error occurred while fetching approved expenses.",
                    error = ex.Message
                });
            }
        }

        [HttpGet("rejected-expenses")]
        public IActionResult GetRejectedExpenses()
        {
            try
            {
                var rejectedExpenses = _context.Expenses
                    .Where(e => e.Status == "Rejected")
                    .GroupBy(e => e.RequestId)
                    .Select(group => new
                    {
                        RequestId = group.Key,
                        EmployeeId = group.First().UserId,
                        EmployeeName = _context.Users
                            .Where(u => u.Id == group.First().UserId)
                            .Select(u => u.Name)
                            .FirstOrDefault(),
                        ManagerId = group.First().ManagerId,
                        ManagerName = _context.Users
                            .Where(u => u.Id == group.First().ManagerId)
                            .Select(u => u.Name)
                            .FirstOrDefault(),
                        RejectionDate = group.Max(e => e.Date),
                        TotalAmount = group.Sum(e => e.Amount),
                        ExpenseCount = group.Count(),
                        Expenses = group.ToList()
                    })
                    .OrderByDescending(r => r.RejectionDate)
                    .ToList();

                return Ok(rejectedExpenses);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error fetching rejected expenses: {ex.Message}");
                return StatusCode(500, new { 
                    message = "An error occurred while fetching rejected expenses.",
                    error = ex.Message
                });
            }
        }
    }

    public class ExpenseStatusUpdate
    {
        public string Status { get; set; }
        public string Comment { get; set; }
        public int ManagerId { get; set; }
    }

    public class PaymentProcessRequest
    {
        public string Status { get; set; } // "Completed" or "Rejected"
        public string Comment { get; set; }
    }

    public class ExpenseDeleteRequest
    {
        public List<int> ExpenseIds { get; set; }
    }
}
