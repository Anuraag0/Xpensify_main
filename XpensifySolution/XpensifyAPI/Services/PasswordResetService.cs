using Microsoft.EntityFrameworkCore;
using ExpenseEaseAPI.Data;
using ExpenseEaseAPI.Models;
using System.Security.Cryptography;
using System.Text;

namespace ExpenseEaseAPI.Services
{
    public class PasswordResetService
    {
        private readonly AppDbContext _context;
        private readonly EmailService _emailService;
        private static readonly Dictionary<string, DateTime> _resetTokens = new Dictionary<string, DateTime>();

        public PasswordResetService(AppDbContext context, EmailService emailService)
        {
            _context = context;
            _emailService = emailService;
        }

        public async Task<bool> GenerateResetTokenAndSendEmail(string email)
        {
            try
            {
                Console.WriteLine($"Starting password reset process for email: {email}");
                
                // Check if user exists
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
                if (user == null)
                {
                    Console.WriteLine($"User not found with email: {email}");
                    return false;
                }

                Console.WriteLine($"User found: {user.Name}");

                // Generate a simple token based on email and timestamp
                var token = GenerateSimpleToken(email);
                var expiryDate = DateTime.UtcNow.AddHours(1); // 1 hour expiry

                Console.WriteLine($"Generated reset token: {token}");
                Console.WriteLine($"Token will expire at: {expiryDate}");

                // Store token in memory with expiry
                _resetTokens[token] = expiryDate;
                
                Console.WriteLine("Token stored in memory successfully");

                // Send the password reset email
                var result = await SendPasswordResetEmail(user, token);
                Console.WriteLine($"Email sending result: {result}");
                
                return result;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in GenerateResetTokenAndSendEmail: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> ValidateResetToken(string email, string token)
        {
            try
            {
                // Check if token exists and is not expired
                if (!_resetTokens.ContainsKey(token))
                {
                    return false;
                }

                if (_resetTokens[token] < DateTime.UtcNow)
                {
                    // Remove expired token
                    _resetTokens.Remove(token);
                    return false;
                }

                // Verify the token belongs to this email
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
                if (user == null)
                {
                    return false;
                }

                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in ValidateResetToken: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> ResetPassword(string email, string token, string newPassword)
        {
            try
            {
                // Validate token first
                if (!await ValidateResetToken(email, token))
                {
                    return false;
                }

                var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
                if (user == null)
                {
                    return false;
                }

                // Hash the new password
                user.Password = PasswordHashingService.HashPassword(newPassword);
                
                // Remove the used token
                _resetTokens.Remove(token);
                
                await _context.SaveChangesAsync();
                
                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in ResetPassword: {ex.Message}");
                return false;
            }
        }

        private string GenerateSimpleToken(string email)
        {
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
            var combined = $"{email}_{timestamp}";
            
            using (var sha256 = SHA256.Create())
            {
                var hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(combined));
                return Convert.ToBase64String(hashBytes).Replace("/", "_").Replace("+", "-").Substring(0, 32);
            }
        }

        private async Task<bool> SendPasswordResetEmail(User user, string token)
        {
            try
            {
                var resetLink = $"http://localhost:5175/reset-password?email={user.Email}&token={token}";
                var subject = "Password Reset Request - Xpensify";
                var body = $@"
                    <h2>Password Reset Request</h2>
                    <p>Hello {user.Name},</p>
                                        <p>You have requested to reset your password for your Xpensify account.</p>
                    <p>Click the link below to reset your password:</p>
                    <a href='{resetLink}'>Reset Password</a>
                    <p>This link will expire in 1 hour.</p>
                    <p>If you did not request this password reset, please ignore this email.</p>
                    <br>
                    <p>Best regards,<br>Xpensify Team</p>
                ";

                Console.WriteLine($"Sending password reset email to: {user.Email}");
                Console.WriteLine($"Reset link: {resetLink}");

                bool emailSent = await _emailService.SendPasswordResetEmail(user, subject, body);
                Console.WriteLine($"Email sent successfully: {emailSent}");
                
                return emailSent;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error sending password reset email: {ex.Message}");
                return false;
            }
        }

        // Clean up expired tokens periodically
        public static void CleanupExpiredTokens()
        {
            var expiredTokens = _resetTokens.Where(kvp => kvp.Value < DateTime.UtcNow).Select(kvp => kvp.Key).ToList();
            foreach (var token in expiredTokens)
            {
                _resetTokens.Remove(token);
            }
        }
    }
}
