
using DAL.Entities;

namespace DAL.Interfaces
{
    public interface IProgramRepo
    {
        Task<List<AcademicProgram>> GetAll();
        Task<AcademicProgram> GetById(long id);
        Task<bool> Add(AcademicProgram program);
        Task<bool> IsNameExists(string name);
        Task<bool> IsNameExists(string name, long excludeId);
        Task<bool> IsUsed(long id);
        Task<bool> Update(AcademicProgram program);
        Task<bool> Delete(long id);
    }
}
