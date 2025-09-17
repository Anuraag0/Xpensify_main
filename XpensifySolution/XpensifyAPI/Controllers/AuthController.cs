using Microsoft.AspNetCore.Mvc;
using ExpenseEaseAPI.DTOs;
using ExpenseEaseAPI.Data;
using ExpenseEaseAPI.Models;
using ExpenseEaseAPI.Services;
using System.Linq;
using System.Threading.Tasks;

namespace ExpenseEaseAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly PasswordResetService _passwordResetService;
        private readonly EmailService _emailService;

        public AuthController(AppDbContext context, PasswordResetService passwordResetService, EmailService emailService)
        {
            _context = context;
            _passwordResetService = passwordResetService;
            _emailService = emailService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDto dto)
        {
            // Validate input
            if (string.IsNullOrEmpty(dto.Name) || string.IsNullOrEmpty(dto.Email) || 
                string.IsNullOrEmpty(dto.Password) || string.IsNullOrEmpty(dto.Role))
            {
                return BadRequest(new { message = "All fields are required." });
            }

            // Check if email is valid
            if (!IsValidEmail(dto.Email))
            {
                return BadRequest(new { message = "Please enter a valid email address." });
            }

            // Check if password meets requirements
            if (!IsValidPassword(dto.Password))
            {
                return BadRequest(new { message = "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character." });
            }

            // Check if email already exists
            if (_context.Users.Any(u => u.Email == dto.Email))
            {
                return BadRequest(new { message = "Email is already registered." });
            }

            // Hash the password before storing
            string hashedPassword = PasswordHashingService.HashPassword(dto.Password);

            // Handle registration based on role
            if (dto.Role == "Finance")
            {
                // Check if this is the first finance user (no existing finance users)
                bool isFirstFinanceUser = !_context.Users.Any(u => u.Role == "Finance");

                if (isFirstFinanceUser)
                {
                    var newUser = new User
                    {
                        Name = dto.Name,
                        Email = dto.Email,
                        Password = hashedPassword,
                        Role = "Finance",
                    };

                    _context.Users.Add(newUser);
                    await _context.SaveChangesAsync();

                    // Send welcome email
                    await _emailService.SendWelcomeEmail(newUser);

                    return Ok(new 
                    { 
                        message = "Registration successful! As the first finance user, you have been automatically approved.",
                        user = new
                        {
                            id = newUser.Id,
                            name = newUser.Name,
                            email = newUser.Email,
                            role = newUser.Role
                        }
                    });
                }
                else
                {
                    var registrationRequest = new FinanceRegistrationRequest
                    {
                        Name = dto.Name,
                        Email = dto.Email,
                        Password = hashedPassword,
                        RequestDate = DateTime.UtcNow,
                        Status = "Pending"
                    };

                    _context.FinanceRegistrationRequests.Add(registrationRequest);
                    await _context.SaveChangesAsync();

                    return Ok(new { 
                        message = "Your finance user registration request has been submitted and is pending approval from an existing finance user.",
                        isPending = true
                    });
                }
            }
            else
            {
                var newUser = new User
                {
                    Name = dto.Name,
                    Email = dto.Email,
                    Password = hashedPassword,
                    Role = dto.Role
                };

                _context.Users.Add(newUser);
                await _context.SaveChangesAsync();

                // Send welcome email
                await _emailService.SendWelcomeEmail(newUser);

                return Ok(new 
                { 
                    message = "Registration successful!",
                    user = new
                    {
                        id = newUser.Id,
                        name = newUser.Name,
                        email = newUser.Email,
                        role = newUser.Role
                    }
                });
            }
        }

        [HttpPost("login")]
        public IActionResult Login(LoginDto dto)
        {
            // Validate input
            if (string.IsNullOrEmpty(dto.Email) || string.IsNullOrEmpty(dto.Password))
            {
                return BadRequest(new { message = "Email and password are required." });
            }

            // Find user by email
            var user = _context.Users.FirstOrDefault(u => u.Email == dto.Email);

            // Check if user exists
            if (user == null)
            {
                // Check if there's a pending finance registration request
                var pendingRequest = _context.FinanceRegistrationRequests
                    .FirstOrDefault(f => f.Email == dto.Email);

                if (pendingRequest != null)
                {
                    return Unauthorized(new
                    {
                        message = "Your finance user registration is still pending approval.",
                        status = pendingRequest.Status
                    });
                }

                return Unauthorized(new { message = "Invalid email or password" });
            }

            // Check for DBNull in nullable fields
            var role = user.Role ?? "DefaultRole"; // DefaultRole as fallback if role is null or DBNull

            // Verify password (ensure it's not null and check hashed password)
            if (!PasswordHashingService.VerifyPassword(dto.Password, user.Password))
            {
                return Unauthorized(new { message = "Invalid email or password" });
            }

            // Return user info without token
            return Ok(new
            {
                id = user.Id,
                name = user.Name,
                email = user.Email,
                role = role
            });
        }

        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
        {
            // Validate input
            if (string.IsNullOrEmpty(dto.Email))
            {
                return BadRequest(new { message = "Email is required." });
            }

            // Check if email is valid
            if (!IsValidEmail(dto.Email))
            {
                return BadRequest(new { message = "Please enter a valid email address." });
            }

            // Generate reset token and send email (even if user doesn't exist, for security)
            var result = await _passwordResetService.GenerateResetTokenAndSendEmail(dto.Email);

            // Always return OK (don't reveal if email exists or not for security)
            return Ok(new { message = "If this email is registered, a reset link has been sent." });
        }
        
        [HttpPost("validate-reset-token")]
        public async Task<IActionResult> ValidateResetToken([FromBody] ValidateResetTokenDto dto)
        {
            if (string.IsNullOrEmpty(dto.Email) || string.IsNullOrEmpty(dto.Token))
            {
                return BadRequest(new { message = "Email and token are required." });
            }

            bool isValid = await _passwordResetService.ValidateResetToken(dto.Email, dto.Token);

            return Ok(new { valid = isValid });
        }

        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto dto)
        {
            if (string.IsNullOrEmpty(dto.Email) || string.IsNullOrEmpty(dto.Token) || string.IsNullOrEmpty(dto.NewPassword))
            {
                return BadRequest(new { message = "Email, token, and new password are required." });
            }

            // Check if password meets requirements
            if (!IsValidPassword(dto.NewPassword))
            {
                return BadRequest(new { message = "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character." });
            }

            bool result = await _passwordResetService.ResetPassword(dto.Email, dto.Token, dto.NewPassword);

            if (result)
            {
                return Ok(new { message = "Password has been reset successfully." });
            }
            else
            {
                return BadRequest(new { message = "Failed to reset password. The token may be invalid or expired." });
            }
        }

        [HttpGet("finance-requests")]
        public IActionResult GetFinanceRequests()
        {
            var requests = _context.FinanceRegistrationRequests
                .Where(f => f.Status == "Pending")
                .Select(f => new {
                    id = f.Id,
                    name = f.Name,
                    email = f.Email,
                    requestDate = f.RequestDate
                })
                .ToList();
                
            return Ok(requests);
        }
        
        [HttpPut("finance-request/{id}")]
        public async Task<IActionResult> ProcessFinanceRequest(int id, [FromBody] FinanceRequestAction action)
        {
            if (action == null || string.IsNullOrEmpty(action.Status) || 
                (action.Status != "Approved" && action.Status != "Rejected"))
            {
                return BadRequest(new { message = "Valid status (Approved or Rejected) is required." });
            }
            
            var request = _context.FinanceRegistrationRequests.FirstOrDefault(f => f.Id == id);
            if (request == null)
            {
                return NotFound(new { message = "Finance registration request not found." });
            }
            
            if (request.Status != "Pending")
            {
                return BadRequest(new { message = $"This request has already been {request.Status.ToLower()}." });
            }
            
            // Update the request status
            request.Status = action.Status;
            request.ApproverId = action.ApproverId;
            request.ApproverComment = action.Comment;
            request.ActionDate = DateTime.UtcNow;
            
            // If approved, create a new user and send welcome email
            if (action.Status == "Approved")
            {
                var newUser = new User
                {
                    Name = request.Name,
                    Email = request.Email,
                    Password = request.Password, // Already hashed
                    Role = "Finance"
                };
                
                _context.Users.Add(newUser);
                await _context.SaveChangesAsync();

                // Send welcome email to the newly approved finance user
                await _emailService.SendWelcomeEmail(newUser);
            }
            
            await _context.SaveChangesAsync();
            
            return Ok(new { 
                message = $"Finance user registration request {action.Status.ToLower()}.",
                status = action.Status
            });
        }

        // Validate email format using regex
        private bool IsValidEmail(string email)
        {
            try
            {
                var addr = new System.Net.Mail.MailAddress(email);
                return addr.Address == email;
            }
            catch
            {
                return false;
            }
        }

        // Password validation: at least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
        private bool IsValidPassword(string password)
        {
            if (string.IsNullOrEmpty(password) || password.Length < 8)
                return false;

            bool hasUppercase = password.Any(char.IsUpper);
            bool hasLowercase = password.Any(char.IsLower);
            bool hasDigit = password.Any(char.IsDigit);
            bool hasSpecialChar = password.Any(c => !char.IsLetterOrDigit(c));

            return hasUppercase && hasLowercase && hasDigit && hasSpecialChar;
        }
    }

    // DTO for finance request approval/rejection
    public class FinanceRequestAction
    {
        public string Status { get; set; } = string.Empty; // "Approved" or "Rejected"
        public int ApproverId { get; set; }
        public string Comment { get; set; } = string.Empty;
    }

    // New DTOs for password reset
    public class ValidateResetTokenDto
    {
        public string Email { get; set; } = string.Empty;
        public string Token { get; set; } = string.Empty;
    }

    public class ResetPasswordDto
    {
        public string Email { get; set; } = string.Empty;
        public string Token { get; set; } = string.Empty;
        public string NewPassword { get; set; } = string.Empty;
    }
}
