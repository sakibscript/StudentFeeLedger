using DAL.EF;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace DAL.Repos;

public class DailyCollectionRepo : IDailyCollectionRepo
{
    private readonly AppDbContext _context;

    public DailyCollectionRepo(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Branch?> GetBranchById(long branchId)
    {
        return await _context.Branches
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == branchId);
    }

    public async Task<List<Payment>> GetDailyPayments(
        long branchId,
        DateTime startUtc,
        DateTime endUtc)
    {
        return await _context.Payments
            .AsNoTracking()
            .Include(x => x.Student)
            .Include(x => x.Reversal)
            .Where(x =>
                x.BranchId == branchId &&
                x.ReceivedAt >= startUtc &&
                x.ReceivedAt < endUtc &&
                (x.PaymentMethod != "Cheque" || x.ChequeStatus == "Cleared"))
            .OrderBy(x => x.ReceivedAt)
            .ToListAsync();
    }

    public async Task<List<PaymentReversal>> GetDailyReversals(
        long branchId,
        DateTime startUtc,
        DateTime endUtc)
    {
        return await _context.PaymentReversals
            .AsNoTracking()
            .Include(x => x.Payment)
                .ThenInclude(x => x.Student)
            .Where(x =>
                x.Payment.BranchId == branchId &&
                x.ReversedAt >= startUtc &&
                x.ReversedAt < endUtc)
            .OrderBy(x => x.ReversedAt)
            .ToListAsync();
    }
}
