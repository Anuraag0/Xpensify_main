using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace ExpenseEaseAPI.DTO
{
    public class ExpenseWithProofDto
    {
        [FromForm]
        public string UserId { get; set; }

        [FromForm]
        public DateTime Date { get; set; }

        [FromForm]
        public string Category { get; set; }

        [FromForm]
        public decimal Amount { get; set; }

        [FromForm]
        public string Description { get; set; }

        [FromForm]
        public string Status { get; set; }

        [FromForm]
        public string ReceiptUrl { get; set; }

        [FromForm]
        public IFormFile Proof { get; set; }
    }
}
