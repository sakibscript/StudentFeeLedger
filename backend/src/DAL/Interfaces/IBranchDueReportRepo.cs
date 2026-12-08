
using DAL.Entities;

namespace DAL.Interfaces;

public interface IBranchDueReportRepo
{
    Task<Branch?> GetBranchById(long branchId);

    Task<List<Student>> GetStudentsByBranchId(long branchId);
}
