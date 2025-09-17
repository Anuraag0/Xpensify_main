using Microsoft.EntityFrameworkCore;
using ExpenseEaseAPI.Models;

namespace ExpenseEaseAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; }
        public DbSet<Expense> Expenses { get; set; }
        public DbSet<ExpenseSubmission> ExpenseSubmissions { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<FinanceRegistrationRequest> FinanceRegistrationRequests { get; set; }
        public DbSet<ManagerAssignment> ManagerAssignments { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure Expense-User relationship (submitter)
            modelBuilder.Entity<Expense>()
                .HasOne(e => e.User)
                .WithMany(u => u.Expenses)
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            // Configure Expense-Manager relationship
            modelBuilder.Entity<Expense>()
                .HasOne(e => e.Manager)
                .WithMany()
                .HasForeignKey(e => e.ManagerId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
