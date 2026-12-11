using DAL.Entities;

namespace DAL.Interfaces
{
    public interface IBranchRepo
    {
        Task<List<Branch>> GetAll();
        Task<Branch?> GetById(long id);
        Task<bool> Add(Branch branch);
        Task<bool> Update(Branch branch);
        Task<bool> IsCodeExists(string code, long? excludeBranchId = null);
    }
}
