using System;

namespace BLL.DTOs
{
    public class PaymentReversalDTO
    {
        public long ReversalId { get; set; }

        public long PaymentId { get; set; }

        public string ReceiptNumber { get; set; } = string.Empty;

        public string StudentName { get; set; } = string.Empty;

        public string PaymentMethod { get; set; } = string.Empty;

        public decimal Amount { get; set; }

        public DateTime ReversedAt { get; set; }

        public string Reason { get; set; } = string.Empty;
    }
}