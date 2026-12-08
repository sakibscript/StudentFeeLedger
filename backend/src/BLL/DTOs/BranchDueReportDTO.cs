using System.Collections.Generic;

namespace BLL.DTOs
{
    public class BranchDueReportDTO
    {
        public long BranchId { get; set; }

        public string BranchName { get; set; } = string.Empty;

        public decimal TotalDue { get; set; }

        public List<BranchDueReportItemDTO> Students { get; set; } = new List<BranchDueReportItemDTO>();
    }
}