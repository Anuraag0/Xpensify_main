using System;
using System.Threading.Tasks;
using ExpenseEaseAPI.Data;
using ExpenseEaseAPI.Models;

namespace ExpenseEaseAPI.Services
{
    public class NotificationService
    {
        private readonly AppDbContext _context;
        
        public NotificationService(AppDbContext context)
        {
            _context = context;
        }
        
        public async Task CreateExpenseNotification(User user, string requestId, decimal totalAmount, string status)
        {
            var notification = new Notification
            {
                UserId = user.Id,
                RelatedEntityId = requestId,
                CreatedAt = DateTime.UtcNow,
                IsRead = false
            };
            
            if (status == "Completed")
            {
                notification.Title = "Expense Reimbursement Approved";
                notification.Message = $"Your expense reimbursement request (ID: {requestId}) for ₹{totalAmount:N2} has been approved. The payment will be processed within 3-5 business days.";
                notification.Type = "expense_approved";
            }
            else if (status == "Rejected")
            {
                notification.Title = "Expense Reimbursement Rejected";
                notification.Message = $"Your expense reimbursement request (ID: {requestId}) for ₹{totalAmount:N2} has been rejected. Please check the comments for more details.";
                notification.Type = "expense_rejected";
            }
            
            _context.Notifications.Add(notification);
            await _context.SaveChangesAsync();
            
            // Log the notification (for development purposes)
            Console.WriteLine($"[NOTIFICATION] To: {user.Name} ({user.Email}), Title: {notification.Title}");
            Console.WriteLine($"Message: {notification.Message}");
        }
        
        public async Task MarkAsRead(int notificationId)
        {
            var notification = await _context.Notifications.FindAsync(notificationId);
            if (notification != null)
            {
                notification.IsRead = true;
                await _context.SaveChangesAsync();
            }
        }
    }
}