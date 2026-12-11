
using DAL.EF;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace DAL.Repos;

public class BranchDueReportRepo : IBranchDueReportRepo
{
    private readonly AppDbContext _context;

    public BranchDueReportRepo(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Branch?> GetBranchById(long branchId)
    {
        return await _context.Branches
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == branchId);
    }

    public async Task<List<Student>> GetStudentsByBranchId(long branchId)
    {
        return await _context.Students
            .AsNoTracking()
            .Where(x => x.BranchId == branchId)
            .Include(x => x.Program)
            .Include(x => x.Payments)
                .ThenInclude(x => x.Reversal)
            .OrderBy(x => x.Name)
            .ToListAsync();
    }
}
