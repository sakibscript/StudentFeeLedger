
using DAL.Entities;

namespace DAL.Interfaces
{
    public interface IStudentRepo
    {
        Task<List<Student>> GetAll(string search);

        Task<Student?> GetById(long id);

        Task<bool> IsBranchActive(long branchId);

        Task<bool> IsProgramActive(long programId);

        Task<List<Course>> GetActiveCourses(
            long programId,
            List<long> courseIds);

        Task<bool> IsMobileExists(
            string mobile,
            long? excludeStudentId = null);

        Task<bool> IsEmailExists(
            string email,
            long? excludeStudentId = null);

        Task<bool> Add(Student student);

        Task<bool> Update(Student student);
    }
}
