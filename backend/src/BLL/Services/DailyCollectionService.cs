
using BLL.DTOs;
using DAL.Interfaces;

namespace BLL.Services;

public class DailyCollectionService
{
    private readonly IDailyCollectionRepo _dailyCollectionRepo;

    public DailyCollectionService(IDailyCollectionRepo dailyCollectionRepo)
    {
        _dailyCollectionRepo = dailyCollectionRepo;
    }

    public async Task<DailyCollectionDTO?> GetDailyCollection(
        long branchId,
        DateOnly collectionDate)
    {
        if (branchId <= 0)
            throw new ArgumentException("A valid branch ID is required.");

        var branch = await _dailyCollectionRepo.GetBranchById(branchId);

        if (branch == null)
            return null;

        var dhakaTimeZone = GetDhakaTimeZone();

        // Start of the requested Dhaka calendar day.
        var localStart = DateTime.SpecifyKind(
            collectionDate.ToDateTime(TimeOnly.MinValue),
            DateTimeKind.Unspecified);

        // Start of the next Dhaka calendar day.
        var localEnd = localStart.AddDays(1);

        // Convert Dhaka local boundaries to UTC.
        var startUtc = TimeZoneInfo.ConvertTimeToUtc(
            localStart, dhakaTimeZone);

        var endUtc = TimeZoneInfo.ConvertTimeToUtc(
            localEnd, dhakaTimeZone);

        var payments = await _dailyCollectionRepo.GetDailyPayments(
            branchId, startUtc, endUtc);

        var reversals = await _dailyCollectionRepo.GetDailyReversals(
            branchId, startUtc, endUtc);

        var paymentItems = payments.Select(payment =>
            new DailyCollectionItemDTO
            {
                PaymentId = payment.Id,
                ReceiptNumber = payment.ReceiptNumber,
                StudentId = payment.StudentId,
                StudentName = payment.Student.Name,
                Amount = payment.Amount,
                ReceivedAt = payment.ReceivedAt,
                CreatedAt = payment.CreatedAt,
                PaymentMethod = payment.PaymentMethod,
                BankName = payment.BankName,
                ChequeNumber = payment.ChequeNumber,
                ChequeDate = payment.ChequeDate,
                ChequeStatus = payment.ChequeStatus,
                ChequeStatusUpdatedAt = payment.ChequeStatusUpdatedAt,
                TransactionId = payment.TransactionId,
                ProviderName = payment.ProviderName,
                SenderMobileNumber = payment.SenderMobileNumber,
                IsReversed = payment.Reversal != null
            }).ToList();

        var reversalItems = reversals.Select(reversal =>
            new PaymentReversalDTO
            {
                ReversalId = reversal.Id,
                PaymentId = reversal.PaymentId,
                ReceiptNumber = reversal.Payment.ReceiptNumber,
                StudentName = reversal.Payment.Student.Name,
                PaymentMethod = reversal.Payment.PaymentMethod,
                Amount = reversal.Payment.Amount,
                ReversedAt = reversal.ReversedAt,
                Reason = reversal.Reason
            }).ToList();

        decimal totalCollection = payments.Sum(x => x.Amount);
        decimal totalReversed = reversals.Sum(x => x.Payment.Amount);

        return new DailyCollectionDTO
        {
            BranchId = branch.Id,
            BranchName = branch.Name,
            CollectionDate = collectionDate.ToDateTime(TimeOnly.MinValue),
            TotalCollection = totalCollection,
            TotalReversed = totalReversed,
            NetCollection = totalCollection - totalReversed,
            Payments = paymentItems,
            Reversals = reversalItems
        };
    }

    private static TimeZoneInfo GetDhakaTimeZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Asia/Dhaka");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById(
                "Bangladesh Standard Time");
        }
        catch (InvalidTimeZoneException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById(
                "Bangladesh Standard Time");
        }
    }
}
