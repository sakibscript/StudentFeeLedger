using System;

namespace BLL.DTOs
{
    public class DailyCollectionItemDTO
    {
        public long PaymentId { get; set; }

        public string ReceiptNumber { get; set; } = string.Empty;

        public long StudentId { get; set; }

        public string StudentName { get; set; } = string.Empty;

        public decimal Amount { get; set; }

        public DateTime ReceivedAt { get; set; }

        public DateTime CreatedAt { get; set; }

        public string PaymentMethod { get; set; } = string.Empty;

        public string? BankName { get; set; }

        public string? ChequeNumber { get; set; }

        public DateTime? ChequeDate { get; set; }

        public string? ChequeStatus { get; set; }

        public DateTime? ChequeStatusUpdatedAt { get; set; }

        public string? TransactionId { get; set; }

        public string? ProviderName { get; set; }

        public string? SenderMobileNumber { get; set; }

        public bool IsReversed { get; set; }
    }
}