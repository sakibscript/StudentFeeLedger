using System;
using System.Collections.Generic;

namespace BLL.DTOs
{
    public class DailyCollectionDTO
    {
        public long BranchId { get; set; }

        public string BranchName { get; set; } = string.Empty;

        public DateTime CollectionDate { get; set; }

        public decimal TotalCollection { get; set; }

        public decimal TotalReversed { get; set; }

        public decimal NetCollection { get; set; }

        public List<DailyCollectionItemDTO> Payments { get; set; } = new List<DailyCollectionItemDTO>();

        public List<PaymentReversalDTO> Reversals { get; set; } = new List<PaymentReversalDTO>();
    }
}