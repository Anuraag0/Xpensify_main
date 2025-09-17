using System;
using System.Net;
using System.Net.Mail;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using ExpenseEaseAPI.Models;

namespace ExpenseEaseAPI.Services
{
    public class EmailService
    {
        private readonly IConfiguration _configuration;
        
        public EmailService(IConfiguration configuration)
        {
            _configuration = configuration;
        }
        
        public async Task<bool> SendPaymentApprovalEmail(User user, string requestId, decimal totalAmount, string status)
        {
            try
            {
                var smtpSettings = _configuration.GetSection("SmtpSettings");
                var host = smtpSettings["Server"] ?? "smtp.gmail.com";
                var port = int.Parse(smtpSettings["Port"] ?? "587");
                var username = smtpSettings["Username"] ?? "anurag.dayama@jadeglobal.com";
                var password = smtpSettings["Password"] ?? "your_app_password";
                var enableSsl = bool.Parse(smtpSettings["EnableSsl"] ?? "true");
                var fromEmail = smtpSettings["FromEmail"] ?? "anurag.dayama@jadeglobal.com";
                var fromName = smtpSettings["FromName"] ?? "Xpensify Finance";
                
                // Debug info
                Console.WriteLine("=== EMAIL SEND ATTEMPT ===");
                Console.WriteLine($"SMTP Server: {host}:{port}");
                Console.WriteLine($"Username: {username}");
                Console.WriteLine($"From: {fromEmail} ({fromName})");
                Console.WriteLine($"To: {user.Email}");
                Console.WriteLine($"SSL Enabled: {enableSsl}");
                
                string subject = status == "Completed" ? 
                    "Expense Reimbursement Approved" : 
                    "Expense Reimbursement Request Rejected";
                
                string messageBody = GetEmailBody(user.Name, requestId, totalAmount, status);
                
                using (var client = new SmtpClient(host, port))
                {
                    client.UseDefaultCredentials = false;
                    client.Credentials = new NetworkCredential(username, password);
                    client.EnableSsl = enableSsl;
                    client.DeliveryMethod = SmtpDeliveryMethod.Network;
                    client.Timeout = 30000; // 30 seconds timeout
                    
                    var mailMessage = new MailMessage
                    {
                        From = new MailAddress(fromEmail, fromName),
                        Subject = subject,
                        Body = messageBody,
                        IsBodyHtml = true
                    };
                    
                    mailMessage.To.Add(user.Email);
                    
                    Console.WriteLine($"Attempting to send email to {user.Email} about expense {requestId} with status {status}");
                    await client.SendMailAsync(mailMessage);
                    Console.WriteLine($"Email sent successfully to {user.Email}");
                    
                    return true;
                }
            }
            catch (SmtpException ex)
            {
                // Handle specific SMTP exceptions
                Console.WriteLine($"SMTP Error sending email: {ex.Message}");
                Console.WriteLine($"SMTP Status Code: {ex.StatusCode}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return false;
            }
            catch (Exception ex)
            {
                // Log the error but don't let it crash the application
                Console.WriteLine($"Error sending email: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return false;
            }
        }

        public async Task<bool> SendPasswordResetEmail(User user, string subject, string messageBody)
        {
            try
            {
                var smtpSettings = _configuration.GetSection("SmtpSettings");
                var host = smtpSettings["Server"] ?? "smtp.gmail.com";
                var port = int.Parse(smtpSettings["Port"] ?? "587");
                var username = smtpSettings["Username"] ?? "anurag.dayama@jadeglobal.com";
                var password = smtpSettings["Password"] ?? "your_app_password";
                var enableSsl = bool.Parse(smtpSettings["EnableSsl"] ?? "true");
                var fromEmail = smtpSettings["FromEmail"] ?? "anurag.dayama@jadeglobal.com";
                var fromName = smtpSettings["FromName"] ?? "Xpensify";
                
                // Detailed debug info
                Console.WriteLine("=== PASSWORD RESET EMAIL SEND ATTEMPT - DETAILED LOG ===");
                Console.WriteLine($"SMTP Server: {host}:{port}");
                Console.WriteLine($"Username: {username}");
                Console.WriteLine($"Password: {(string.IsNullOrEmpty(password) ? "Not configured" : "Configured (hidden)")}");
                Console.WriteLine($"From: {fromEmail} ({fromName})");
                Console.WriteLine($"To: {user.Email}");
                Console.WriteLine($"SSL Enabled: {enableSsl}");
                Console.WriteLine($"Subject: {subject}");
                
                using (var client = new SmtpClient(host, port))
                {
                    Console.WriteLine("Setting up SMTP client...");
                    
                    client.UseDefaultCredentials = false;
                    client.Credentials = new NetworkCredential(username, password);
                    client.EnableSsl = enableSsl;
                    client.DeliveryMethod = SmtpDeliveryMethod.Network;
                    client.Timeout = 30000; // 30 seconds timeout
                    
                    Console.WriteLine("Creating mail message...");
                    
                    var mailMessage = new MailMessage
                    {
                        From = new MailAddress(fromEmail, fromName),
                        Subject = subject,
                        Body = messageBody,
                        IsBodyHtml = true
                    };
                    
                    mailMessage.To.Add(user.Email);
                    
                    Console.WriteLine($"Attempting to send password reset email to {user.Email}");
                    await client.SendMailAsync(mailMessage);
                    Console.WriteLine($"Password reset email sent successfully to {user.Email}");
                    
                    return true;
                }
            }
            catch (SmtpException ex)
            {
                Console.WriteLine($"SMTP Error sending password reset email: {ex.Message}");
                Console.WriteLine($"SMTP Status Code: {ex.StatusCode}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                
                // Additional SMTP error diagnostic information
                if (ex.InnerException != null)
                {
                    Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
                    Console.WriteLine($"Inner exception type: {ex.InnerException.GetType().Name}");
                }
                
                return false;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error sending password reset email: {ex.Message}");
                Console.WriteLine($"Exception type: {ex.GetType().Name}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                
                if (ex.InnerException != null)
                {
                    Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
                    Console.WriteLine($"Inner exception type: {ex.InnerException.GetType().Name}");
                }
                
                return false;
            }
        }

        public async Task<bool> SendWelcomeEmail(User user)
        {
            try
            {
                var smtpSettings = _configuration.GetSection("SmtpSettings");
                var host = smtpSettings["Server"] ?? "smtp.gmail.com";
                var port = int.Parse(smtpSettings["Port"] ?? "587");
                var username = smtpSettings["Username"] ?? "anurag.dayama@jadeglobal.com";
                var password = smtpSettings["Password"] ?? "your_app_password";
                var enableSsl = bool.Parse(smtpSettings["EnableSsl"] ?? "true");
                var fromEmail = smtpSettings["FromEmail"] ?? "anurag.dayama@jadeglobal.com";
                var fromName = smtpSettings["FromName"] ?? "Xpensify";
                
                Console.WriteLine("=== WELCOME EMAIL SEND ATTEMPT ===");
                Console.WriteLine($"SMTP Server: {host}:{port}");
                Console.WriteLine($"Username: {username}");
                Console.WriteLine($"From: {fromEmail} ({fromName})");
                Console.WriteLine($"To: {user.Email}");
                Console.WriteLine($"SSL Enabled: {enableSsl}");
                
                string subject = "Welcome to Xpensify!";
                string messageBody = GetWelcomeEmailBody(user.Name, user.Role);
                
                using (var client = new SmtpClient(host, port))
                {
                    Console.WriteLine("Setting up SMTP client for welcome email...");
                    
                    client.UseDefaultCredentials = false;
                    client.Credentials = new NetworkCredential(username, password);
                    client.EnableSsl = enableSsl;
                    client.DeliveryMethod = SmtpDeliveryMethod.Network;
                    client.Timeout = 30000; // 30 seconds timeout
                    
                    var mailMessage = new MailMessage
                    {
                        From = new MailAddress(fromEmail, fromName),
                        Subject = subject,
                        Body = messageBody,
                        IsBodyHtml = true
                    };
                    
                    mailMessage.To.Add(user.Email);
                    
                    Console.WriteLine($"Attempting to send welcome email to {user.Email}");
                    await client.SendMailAsync(mailMessage);
                    Console.WriteLine($"Welcome email sent successfully to {user.Email}");
                    
                    return true;
                }
            }
            catch (SmtpException ex)
            {
                Console.WriteLine($"SMTP Error sending welcome email: {ex.Message}");
                Console.WriteLine($"SMTP Status Code: {ex.StatusCode}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                
                if (ex.InnerException != null)
                {
                    Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
                }
                
                return false;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error sending welcome email: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                
                if (ex.InnerException != null)
                {
                    Console.WriteLine($"Inner exception: {ex.InnerException.Message}");
                }
                
                return false;
            }
        }
        
        private string GetWelcomeEmailBody(string userName, string role)
        {
            string dashboardLink = "http://localhost:5173/dashboard";
            string roleSpecificText = "";
            
            switch (role)
            {
                case "Employee":
                    roleSpecificText = "As an employee, you can submit expense requests, track their status, and view your reimbursement history.";
                    break;
                case "Manager":
                    roleSpecificText = "As a manager, you can review expense submissions from your team members, approve or reject requests, and track department spending.";
                    break;
                case "Finance":
                    roleSpecificText = "As a finance team member, you can process approved expenses, generate reports, and manage the company's expense policies.";
                    break;
                default:
                    roleSpecificText = "You can now start using our expense management platform to simplify your workflow.";
                    break;
            }
            
            return $@"
            <!DOCTYPE html>
            <html lang='en'>
            <head>
                <meta charset='utf-8'>
                <meta name='viewport' content='width=device-width, initial-scale=1.0'>
                <title>Welcome to Xpensify - Your Journey Begins!</title>
                <style>
                    * {{
                        box-sizing: border-box;
                        margin: 0;
                        padding: 0;
                    }}
                    body {{
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, Arial, sans-serif;
                        line-height: 1.6;
                        color: #2c3e50;
                        background-color: #f8fafc;
                        margin: 0;
                        padding: 0;
                    }}
                    .email-wrapper {{
                        background-color: #f8fafc;
                        padding: 20px 10px;
                        min-height: 100vh;
                    }}
                    .container {{
                        max-width: 650px;
                        margin: 0 auto;
                        background-color: #ffffff;
                        border-radius: 12px;
                        overflow: hidden;
                        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
                    }}
                    .header {{
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 40px 30px;
                        text-align: center;
                        position: relative;
                    }}
                    .header::before {{
                        content: '';
                        position: absolute;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: url('data:image/svg+xml,<svg xmlns=""http://www.w3.org/2000/svg"" viewBox=""0 0 100 20""><defs><radialGradient id=""a"" cx="".5"" cy="".5"" r="".5""><stop offset=""0"" stop-color=""%23FFF"" stop-opacity="".1""/><stop offset=""1"" stop-color=""%23FFF"" stop-opacity=""0""/></radialGradient></defs><rect width=""100"" height=""20"" fill=""url(%23a)""/></svg>') repeat-x;
                        opacity: 0.2;
                    }}
                    .header h1 {{
                        font-size: 2.5em;
                        font-weight: 700;
                        letter-spacing: -1px;
                        margin-bottom: 10px;
                        position: relative;
                        z-index: 1;
                    }}
                    .header-subtitle {{
                        font-size: 1.1em;
                        opacity: 0.9;
                        position: relative;
                        z-index: 1;
                    }}
                    .content {{
                        padding: 40px 30px;
                    }}
                    .greeting {{
                        font-size: 1.5em;
                        font-weight: 600;
                        color: #2c3e50;
                        margin-bottom: 25px;
                        text-align: center;
                    }}
                    .welcome-card {{
                        background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
                        border-radius: 12px;
                        padding: 25px;
                        margin-bottom: 30px;
                        border-left: 5px solid #667eea;
                        position: relative;
                    }}
                    .welcome-card::before {{
                        content: '🎉';
                        position: absolute;
                        top: 15px;
                        right: 20px;
                        font-size: 2em;
                    }}
                    .welcome-text {{
                        font-size: 1.1em;
                        line-height: 1.7;
                        margin-bottom: 15px;
                    }}
                    .role-badge {{
                        display: inline-block;
                        background: #667eea;
                        color: white;
                        padding: 5px 15px;
                        border-radius: 20px;
                        font-weight: 600;
                        font-size: 0.9em;
                        text-transform: uppercase;
                        letter-spacing: 0.5px;
                    }}
                    .features-section {{
                        background-color: #f8fafc;
                        border-radius: 12px;
                        padding: 30px;
                        margin-bottom: 30px;
                    }}
                    .features-title {{
                        text-align: center;
                        font-size: 1.3em;
                        font-weight: 600;
                        color: #2c3e50;
                        margin-bottom: 25px;
                    }}
                    .feature-grid {{
                        display: table;
                        width: 100%;
                    }}
                    .feature-item {{
                        display: table-row;
                        margin-bottom: 20px;
                    }}
                    .feature-icon {{
                        display: table-cell;
                        width: 60px;
                        vertical-align: top;
                        padding-right: 15px;
                    }}
                    .feature-icon-circle {{
                        width: 50px;
                        height: 50px;
                        border-radius: 50%;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 1.2em;
                        font-weight: 700;
                    }}
                    .feature-content {{
                        display: table-cell;
                        vertical-align: top;
                        padding-bottom: 20px;
                    }}
                    .feature-title {{
                        font-size: 1.1em;
                        font-weight: 600;
                        color: #2c3e50;
                        margin-bottom: 8px;
                    }}
                    .feature-desc {{
                        color: #5a6c7d;
                        line-height: 1.5;
                        margin: 0;
                    }}
                    .cta-section {{
                        text-align: center;
                        margin: 40px 0;
                    }}
                    .cta-button {{
                        display: inline-block;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 16px 40px;
                        text-decoration: none;
                        border-radius: 50px;
                        font-weight: 600;
                        font-size: 1.1em;
                        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
                        transition: all 0.3s ease;
                        text-transform: uppercase;
                        letter-spacing: 1px;
                    }}
                    .help-section {{
                        background-color: #e8f2ff;
                        border-radius: 8px;
                        padding: 20px;
                        margin-top: 30px;
                        border-left: 4px solid #667eea;
                    }}
                    .help-text {{
                        color: #2c3e50;
                        margin: 0;
                        font-size: 0.95em;
                        line-height: 1.6;
                    }}
                    .footer {{
                        background-color: #2c3e50;
                        color: #bdc3c7;
                        text-align: center;
                        padding: 30px;
                        font-size: 0.9em;
                    }}
                    .footer-title {{
                        color: white;
                        font-weight: 600;
                        margin-bottom: 15px;
                    }}
                    .footer-links {{
                        margin: 15px 0;
                    }}
                    .footer-link {{
                        color: #3498db;
                        text-decoration: none;
                        margin: 0 10px;
                    }}
                    .copyright {{
                        margin-top: 20px;
                        padding-top: 20px;
                        border-top: 1px solid #34495e;
                        font-size: 0.85em;
                    }}
                    
                    @media only screen and (max-width: 600px) {{
                        .email-wrapper {{
                            padding: 10px 5px;
                        }}
                        .header {{
                            padding: 30px 20px;
                        }}
                        .header h1 {{
                            font-size: 2em;
                        }}
                        .content {{
                            padding: 30px 20px;
                        }}
                        .features-section {{
                            padding: 20px;
                        }}
                        .feature-icon {{
                            width: 50px;
                            padding-right: 10px;
                        }}
                        .feature-icon-circle {{
                            width: 40px;
                            height: 40px;
                        }}
                        .cta-button {{
                            padding: 14px 30px;
                            font-size: 1em;
                        }}
                    }}
                </style>
            </head>
            <body>
                <div class='email-wrapper'>
                    <div class='container'>
                        <div class='header'>
                            <h1>✨ Xpensify</h1>
                            <div class='header-subtitle'>Smart Expense Management Made Simple</div>
                        </div>
                        
                        <div class='content'>
                            <div class='greeting'>
                                Welcome aboard, {userName}! 🚀
                            </div>
                            
                            <div class='welcome-card'>
                                <div class='welcome-text'>
                                    <strong>Congratulations!</strong> Your Xpensify account has been successfully created. 
                                    You've been assigned the <span class='role-badge'>{role}</span> role and are now ready to experience the future of expense management.
                                </div>
                                <div style='margin-top: 15px; font-style: italic; color: #2c3e50;'>
                                    {roleSpecificText}
                                </div>
                            </div>
                            
                            <div class='features-section'>
                                <div class='features-title'>🌟 What Makes Xpensify Special?</div>
                                
                                <div class='feature-grid'>
                                    <div class='feature-item'>
                                        <div class='feature-icon'>
                                            <div class='feature-icon-circle'>📱</div>
                                        </div>
                                        <div class='feature-content'>
                                            <div class='feature-title'>Lightning-Fast Submissions</div>
                                            <div class='feature-desc'>Upload receipts and submit expenses in under 30 seconds with our intuitive interface</div>
                                        </div>
                                    </div>
                                    
                                    <div class='feature-item'>
                                        <div class='feature-icon'>
                                            <div class='feature-icon-circle'>📊</div>
                                        </div>
                                        <div class='feature-content'>
                                            <div class='feature-title'>Real-Time Analytics</div>
                                            <div class='feature-desc'>Monitor expense status, approval workflows, and spending patterns with live updates</div>
                                        </div>
                                    </div>
                                    
                                    <div class='feature-item'>
                                        <div class='feature-icon'>
                                            <div class='feature-icon-circle'>🔒</div>
                                        </div>
                                        <div class='feature-content'>
                                            <div class='feature-title'>Bank-Grade Security</div>
                                            <div class='feature-desc'>Your financial data is protected with enterprise-level encryption and security protocols</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div class='cta-section'>
                                <a href='{dashboardLink}' class='cta-button'>🚀 Launch Dashboard</a>
                                <div style='margin-top: 15px; color: #5a6c7d; font-size: 0.9em;'>
                                    Start managing your expenses like a pro!
                                </div>
                            </div>
                            
                            <div class='help-section'>
                                <div class='help-text'>
                                    <strong>💡 Need Help Getting Started?</strong><br>
                                    Our dedicated support team is here to help you make the most of Xpensify. 
                                    Visit our Help Center or contact us directly for personalized assistance.
                                </div>
                            </div>
                        </div>
                        
                        <div class='footer'>
                            <div class='footer-title'>Xpensify Team</div>
                            <div>Making expense management effortless, one receipt at a time.</div>
                            
                            <div class='footer-links'>
                                <a href='#' class='footer-link'>Help Center</a> |
                                <a href='#' class='footer-link'>Contact Support</a> |
                                <a href='#' class='footer-link'>Privacy Policy</a>
                            </div>
                            
                            <div class='copyright'>
                                <div>© {DateTime.Now.Year} Xpensify. All rights reserved.</div>
                                <div style='margin-top: 8px;'>This email was sent to you because you created an account with Xpensify.</div>
                                <div style='font-size: 0.8em; margin-top: 5px;'>Please do not reply to this automated email.</div>
                            </div>
                        </div>
                    </div>
                </div>
            </body>
            </html>";
        }
        
        private string GetEmailBody(string userName, string requestId, decimal totalAmount, string status)
        {
            string backgroundColor = status == "Completed" ? "#edf7ed" : "#fdeded";
            string statusColor = status == "Completed" ? "#4caf50" : "#f44336";
            string statusIcon = status == "Completed" ? "✓" : "✗";
            string statusText = status == "Completed" ? "APPROVED" : "REJECTED";
            string messageText = status == "Completed" ?
                $"Your expense reimbursement request for ₹{totalAmount:N2} has been approved and the payment process has been initiated. The amount will be credited to your registered account within 3-5 business days." :
                $"Your expense reimbursement request for ₹{totalAmount:N2} has been rejected by the finance department. Please check the comments provided on your request for more information about why it was rejected.";
                
            return $@"
            <!DOCTYPE html>
            <html lang='en'>
            <head>
                <meta charset='utf-8'>
                <meta name='viewport' content='width=device-width, initial-scale=1.0'>
                <title>Expense Request {statusText} - Xpensify</title>
                <style>
                    * {{
                        box-sizing: border-box;
                        margin: 0;
                        padding: 0;
                    }}
                    body {{
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, Arial, sans-serif;
                        line-height: 1.6;
                        color: #2c3e50;
                        background-color: #f8fafc;
                        margin: 0;
                        padding: 0;
                    }}
                    .email-wrapper {{
                        background-color: #f8fafc;
                        padding: 20px 10px;
                        min-height: 100vh;
                    }}
                    .container {{
                        max-width: 650px;
                        margin: 0 auto;
                        background-color: #ffffff;
                        border-radius: 12px;
                        overflow: hidden;
                        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
                    }}
                    .header {{
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 40px 30px;
                        text-align: center;
                        position: relative;
                    }}
                    .header::before {{
                        content: '';
                        position: absolute;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: url('data:image/svg+xml,<svg xmlns=""http://www.w3.org/2000/svg"" viewBox=""0 0 100 20""><defs><radialGradient id=""a"" cx="".5"" cy="".5"" r="".5""><stop offset=""0"" stop-color=""%23FFF"" stop-opacity="".1""/><stop offset=""1"" stop-color=""%23FFF"" stop-opacity=""0""/></radialGradient></defs><rect width=""100"" height=""20"" fill=""url(%23a)""/></svg>') repeat-x;
                        opacity: 0.2;
                    }}
                    .header h1 {{
                        font-size: 2.2em;
                        font-weight: 700;
                        margin-bottom: 5px;
                        position: relative;
                        z-index: 1;
                    }}
                    .header-subtitle {{
                        font-size: 1em;
                        opacity: 0.9;
                        position: relative;
                        z-index: 1;
                    }}
                    .content {{
                        padding: 40px 30px;
                    }}
                    .greeting {{
                        font-size: 1.4em;
                        font-weight: 600;
                        color: #2c3e50;
                        margin-bottom: 25px;
                    }}
                    .status-card {{
                        background: {backgroundColor};
                        border-radius: 12px;
                        padding: 25px;
                        margin-bottom: 30px;
                        border-left: 5px solid {statusColor};
                        position: relative;
                        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
                    }}
                    .status-header {{
                        display: flex;
                        align-items: center;
                        margin-bottom: 20px;
                    }}
                    .status-icon {{
                        width: 60px;
                        height: 60px;
                        border-radius: 50%;
                        background-color: {statusColor};
                        color: white;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 1.8em;
                        font-weight: bold;
                        margin-right: 20px;
                        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
                    }}
                    .status-text {{
                        flex: 1;
                    }}
                    .status-title {{
                        font-size: 1.5em;
                        font-weight: 700;
                        color: {statusColor};
                        margin-bottom: 5px;
                        text-transform: uppercase;
                        letter-spacing: 1px;
                    }}
                    .status-subtitle {{
                        color: #5a6c7d;
                        font-size: 1em;
                    }}
                    .message-text {{
                        font-size: 1.1em;
                        line-height: 1.7;
                        color: #2c3e50;
                    }}
                    .details-section {{
                        background: linear-gradient(135deg, #f8fafc 0%, #e9ecef 100%);
                        border-radius: 12px;
                        padding: 30px;
                        margin: 30px 0;
                    }}
                    .details-title {{
                        font-size: 1.3em;
                        font-weight: 600;
                        color: #2c3e50;
                        margin-bottom: 20px;
                        text-align: center;
                    }}
                    .details-grid {{
                        display: table;
                        width: 100%;
                    }}
                    .detail-row {{
                        display: table-row;
                        border-bottom: 1px solid #dee2e6;
                    }}
                    .detail-row:last-child {{
                        border-bottom: none;
                    }}
                    .detail-label {{
                        display: table-cell;
                        padding: 12px 15px 12px 0;
                        font-weight: 600;
                        color: #495057;
                        width: 40%;
                        vertical-align: middle;
                    }}
                    .detail-value {{
                        display: table-cell;
                        padding: 12px 0;
                        color: #2c3e50;
                        font-weight: 500;
                        vertical-align: middle;
                    }}
                    .amount-highlight {{
                        font-size: 1.3em;
                        font-weight: 700;
                        color: {statusColor};
                    }}
                    .next-steps {{
                        background: #e8f4f8;
                        border: 1px solid #b8e6f0;
                        border-radius: 8px;
                        padding: 20px;
                        margin: 30px 0;
                    }}
                    .next-steps-title {{
                        font-size: 1.1em;
                        font-weight: 600;
                        color: #2c3e50;
                        margin-bottom: 12px;
                        display: flex;
                        align-items: center;
                    }}
                    .next-steps-title::before {{
                        content: '💡';
                        margin-right: 10px;
                        font-size: 1.2em;
                    }}
                    .next-steps-text {{
                        color: #5a6c7d;
                        line-height: 1.6;
                    }}
                    .cta-section {{
                        text-align: center;
                        margin: 30px 0;
                    }}
                    .cta-button {{
                        display: inline-block;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 14px 35px;
                        text-decoration: none;
                        border-radius: 50px;
                        font-weight: 600;
                        font-size: 1em;
                        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
                        text-transform: uppercase;
                        letter-spacing: 0.5px;
                    }}
                    .footer {{
                        background-color: #2c3e50;
                        color: #bdc3c7;
                        text-align: center;
                        padding: 30px;
                        font-size: 0.9em;
                    }}
                    .footer-title {{
                        color: white;
                        font-weight: 600;
                        margin-bottom: 10px;
                    }}
                    .footer-links {{
                        margin: 15px 0;
                    }}
                    .footer-link {{
                        color: #3498db;
                        text-decoration: none;
                        margin: 0 10px;
                    }}
                    .copyright {{
                        margin-top: 20px;
                        padding-top: 15px;
                        border-top: 1px solid #34495e;
                        font-size: 0.85em;
                    }}
                    
                    @media only screen and (max-width: 600px) {{
                        .email-wrapper {{
                            padding: 10px 5px;
                        }}
                        .header {{
                            padding: 30px 20px;
                        }}
                        .header h1 {{
                            font-size: 1.8em;
                        }}
                        .content {{
                            padding: 30px 20px;
                        }}
                        .status-header {{
                            flex-direction: column;
                            text-align: center;
                        }}
                        .status-icon {{
                            margin-right: 0;
                            margin-bottom: 15px;
                        }}
                        .details-section {{
                            padding: 20px;
                        }}
                        .detail-label, .detail-value {{
                            display: block;
                            width: 100%;
                            padding: 8px 0;
                        }}
                        .detail-label {{
                            font-weight: 700;
                            color: #2c3e50;
                        }}
                    }}
                </style>
            </head>
            <body>
                <div class='email-wrapper'>
                    <div class='container'>
                        <div class='header'>
                            <h1>💼 Xpensify</h1>
                            <div class='header-subtitle'>Expense Management Update</div>
                        </div>
                        
                        <div class='content'>
                            <div class='greeting'>
                                Hi {userName},
                            </div>
                            
                            <div class='status-card'>
                                <div class='status-header'>
                                    <div class='status-icon'>{statusIcon}</div>
                                    <div class='status-text'>
                                        <div class='status-title'>{statusText}</div>
                                        <div class='status-subtitle'>
                                            {(status == "Completed" ? "Your expense has been approved!" : "Your expense requires attention")}
                                        </div>
                                    </div>
                                </div>
                                <div class='message-text'>
                                    {messageText}
                                </div>
                            </div>
                            
                            <div class='details-section'>
                                <div class='details-title'>📋 Request Summary</div>
                                <div class='details-grid'>
                                    <div class='detail-row'>
                                        <div class='detail-label'>Request ID:</div>
                                        <div class='detail-value'><strong>#{requestId}</strong></div>
                                    </div>
                                    <div class='detail-row'>
                                        <div class='detail-label'>Amount:</div>
                                        <div class='detail-value amount-highlight'>₹{totalAmount:N2}</div>
                                    </div>
                                    <div class='detail-row'>
                                        <div class='detail-label'>Status:</div>
                                        <div class='detail-value'><strong>{statusText}</strong></div>
                                    </div>
                                    <div class='detail-row'>
                                        <div class='detail-label'>Processed On:</div>
                                        <div class='detail-value'>{DateTime.Now:dd MMMM yyyy 'at' HH:mm}</div>
                                    </div>
                                </div>
                            </div>
                            
                            <div class='next-steps'>
                                <div class='next-steps-title'>
                                    {(status == "Completed" ? "What happens next?" : "Need help with your request?")}
                                </div>
                                <div class='next-steps-text'>
                                    {(status == "Completed" ? 
                                        "Your reimbursement is being processed by our finance team. You'll receive the payment in your registered bank account within 3-5 business days. Keep an eye on your account!" : 
                                        "If you have questions about why your request was rejected, you can view detailed feedback in your dashboard or contact our finance team directly for clarification.")}
                                </div>
                            </div>
                            
                            <div class='cta-section'>
                                <a href='http://localhost:5173/dashboard' class='cta-button'>
                                    {(status == "Completed" ? "View Dashboard" : "Review Feedback")}
                                </a>
                            </div>
                            
                            <div style='text-align: center; margin-top: 30px; padding: 20px; background-color: #f8fafc; border-radius: 8px;'>
                                <div style='font-size: 0.95em; color: #5a6c7d; line-height: 1.6;'>
                                    <strong>Questions or concerns?</strong><br>
                                    Our finance team is here to help! Contact us for any assistance with your expense requests.
                                </div>
                            </div>
                        </div>
                        
                        <div class='footer'>
                            <div class='footer-title'>Xpensify Finance Team</div>
                            <div>Streamlining your expense management experience</div>
                            
                            <div class='footer-links'>
                                <a href='#' class='footer-link'>Dashboard</a> |
                                <a href='#' class='footer-link'>Support</a> |
                                <a href='#' class='footer-link'>Help Center</a>
                            </div>
                            
                            <div class='copyright'>
                                <div>© {DateTime.Now.Year} Xpensify. All rights reserved.</div>
                                <div style='margin-top: 5px; font-size: 0.8em;'>This is an automated notification. Please do not reply to this email.</div>
                            </div>
                        </div>
                    </div>
                </div>
            </body>
            </html>";
        }
    }
}