
namespace BLL.DTOs
{
    public class BranchDueReportItemDTO
    {
        public long StudentId { get; set; }

        public string StudentName { get; set; } = string.Empty;

        public string MobileNumber { get; set; } = string.Empty;

        public string? Email { get; set; }

        public string? Address { get; set; }

        public string ProgramName { get; set; } = string.Empty;

        public decimal TotalPayable { get; set; }

        public decimal TotalPaid { get; set; }

        public decimal TotalDue { get; set; }

        public List<PaymentDTO> Payments { get; set; } = new List<PaymentDTO>();
    }
}
