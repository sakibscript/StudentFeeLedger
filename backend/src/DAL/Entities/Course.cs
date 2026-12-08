
namespace DAL.Entities;

public class Course
{
    public long Id { get; set; }

    public long ProgramId { get; set; }

    public string Name { get; set; } = string.Empty;

    public decimal Fee { get; set; }

    public bool IsActive { get; set; } = true;

    public AcademicProgram Program { get; set; } = null!;
}
