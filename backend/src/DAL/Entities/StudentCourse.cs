namespace DAL.Entities;

public class StudentCourse
{
    public long Id { get; set; }

    public long StudentId { get; set; }

    public long CourseId { get; set; }

    public string CourseNameSnapshot { get; set; } = string.Empty;

    public decimal FeeSnapshot { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal PayableAmount { get; set; }

    public Student Student { get; set; } = null!;

    public Course Course { get; set; } = null!;
}