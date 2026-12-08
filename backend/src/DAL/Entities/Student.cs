
namespace DAL.Entities
{
    public class Student
    {
        public long Id { get; set; }

        public string Name { get; set; } = string.Empty;

        public string Mobile { get; set; } = string.Empty;

        public string? Email { get; set; }

        public string? Address { get; set; }

        public long BranchId { get; set; }

        public long ProgramId { get; set; }

        public decimal DiscountPercent { get; set; }

        public decimal TotalFee { get; set; }

        public decimal TotalDiscount { get; set; }

        public decimal TotalPayable { get; set; }

        public DateTime AdmittedAt { get; set; }

        public Branch Branch { get; set; } = null!;

        public AcademicProgram Program { get; set; } = null!;

        public ICollection<StudentCourse> StudentCourses { get; set; }
            = new List<StudentCourse>();

        public ICollection<Payment> Payments { get; set; }
            = new List<Payment>();
    }
}
