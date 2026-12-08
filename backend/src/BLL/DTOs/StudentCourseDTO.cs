namespace BLL.DTOs
{
    public class StudentCourseDTO
    {
        public long StudentCourseId { get; set; }

        public long CourseId { get; set; }

        public string CourseName { get; set; } = string.Empty;

        public decimal Fee { get; set; }

        public decimal DiscountPercentage { get; set; }

        public decimal DiscountAmount { get; set; }

        public decimal PayableAmount { get; set; }

        public decimal PaidAmount { get; set; }

        public decimal DueAmount { get; set; }
    }
}