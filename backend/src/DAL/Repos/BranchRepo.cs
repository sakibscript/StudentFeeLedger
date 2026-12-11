using DAL.EF;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace DAL.Repos
{
    public class BranchRepo : IBranchRepo
    {
        private readonly AppDbContext _context;

        public BranchRepo(AppDbContext context)
        {
            _context = context;
        }

        public async Task<List<Branch>> GetAll()
        {
            return await _context.Branches
                .AsNoTracking()
                .OrderBy(x => x.Name)
                .ToListAsync();
        }

        public async Task<Branch?> GetById(long id)
        {
            return await _context.Branches
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == id);
        }

        public async Task<bool> Add(Branch branch)
        {
            await _context.Branches.AddAsync(branch);
            return await _context.SaveChangesAsync() > 0;
        }

        public async Task<bool> Update(Branch branch)
        {
            _context.Branches.Update(branch);
            return await _context.SaveChangesAsync() > 0;
        }

        public async Task<bool> IsCodeExists(string code, long? excludeBranchId = null)
        {
            return await _context.Branches.AnyAsync(x =>
                x.Code.ToLower() == code.ToLower() &&
                (!excludeBranchId.HasValue || x.Id != excludeBranchId.Value));
        }
    }
}
