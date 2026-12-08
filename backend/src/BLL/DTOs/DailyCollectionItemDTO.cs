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

        public bool IsReversed { get; set; }
    }
}