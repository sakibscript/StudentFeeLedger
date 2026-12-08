using DAL.Entities;

namespace DAL.Interfaces
{
    public interface ICourseRepo
    {
        Task<List<Course>> GetAll();
        Task<Course> GetById(long id);
        Task<bool> IsNameExists(long programId, string name);
        Task<bool> IsNameExists(long programId, string name, long excludeId);
        Task<bool> IsProgramExists(long programId);
        Task<bool> IsUsed(long id);
        Task<bool> Add(Course course);
        Task<bool> Update(Course course);
        Task<bool> Delete(long id);
    }
}
