using DAL.Entities;

namespace DAL.Interfaces;

public interface IDailyCollectionRepo
{
    Task<Branch?> GetBranchById(long branchId);

    Task<List<Payment>> GetDailyPayments(
        long branchId,
        DateTime startUtc,
        DateTime endUtc);

    Task<List<PaymentReversal>> GetDailyReversals(
        long branchId,
        DateTime startUtc,
        DateTime endUtc);
}
