
namespace BLL.DTOs
{
    public class StudentDetailsDTO
    {
        public long StudentId { get; set; }

        public string StudentName { get; set; } = string.Empty;

        public string MobileNumber { get; set; } = string.Empty;

        public string? Email { get; set; }

        public string? Address { get; set; }

        public string BranchName { get; set; } = string.Empty;

        public string ProgramName { get; set; } = string.Empty;

        public decimal TotalFee { get; set; }

        public decimal TotalDiscount { get; set; }

        public decimal TotalPayable { get; set; }

        public List<StudentCourseDTO> StudentCourses { get; set; }
            = new List<StudentCourseDTO>();
    }
}
