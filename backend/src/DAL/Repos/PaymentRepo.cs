
using System.Data;
using DAL.EF;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace DAL.Repos;

public class PaymentRepo : IPaymentRepo
{
    private readonly AppDbContext _context;

    public PaymentRepo(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Payment> CreateAsync(long studentId, Payment payment)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.ReadCommitted);

        var student = await LockStudentAsync(studentId);

        if (student == null)
            throw new KeyNotFoundException("Student not found.");

        // Payments cannot be backdated to a day before the student's admission.
        if (payment.ReceivedAt.AddHours(6).Date < student.AdmittedAt.AddHours(6).Date)
            throw new InvalidOperationException("Payment date cannot be earlier than the student's admission date.");

        // Validate branch ID for the 10-digit receipt format.
        if (student.BranchId < 1 || student.BranchId > 99)
            throw new InvalidOperationException(
                "Branch ID must be between 1 and 99 to generate a 10-digit receipt.");

        // Only confirmed and non-reversed payments count.
        decimal paidAmount =
            await GetEffectivePaidAmountAsync(studentId);

        decimal dueAmount = student.TotalPayable - paidAmount;

        if (dueAmount <= 0 || payment.Amount > dueAmount)
            throw new InvalidOperationException(
                "Payment amount cannot exceed the student's current due amount.");

        // Generate the next branch-specific receipt number.
        long nextNumber =
            await GetNextReceiptNumberAsync(student.BranchId);

        if (nextNumber > 99999999)
            throw new InvalidOperationException(
                "Receipt sequence limit reached for this branch.");

        payment.StudentId = studentId;
        payment.BranchId = student.BranchId;

        payment.ReceiptNumber =
            student.BranchId.ToString("D2") +
            nextNumber.ToString("D8");

        _context.Payments.Add(payment);

        await _context.SaveChangesAsync();

        await transaction.CommitAsync();

        return payment;
    }

    public async Task<List<Payment>> GetByStudentAsync(long studentId)
    {
        if (!await _context.Students.AnyAsync(x => x.Id == studentId))
            throw new KeyNotFoundException("Student not found.");

        return await _context.Payments
            .AsNoTracking()
            .Include(x => x.Reversal)
            .Where(x => x.StudentId == studentId)
            .OrderByDescending(x => x.ReceivedAt)
            .ThenByDescending(x => x.Id)
            .ToListAsync();
    }

    public async Task<decimal> GetDueBalanceAsync(long studentId)
    {
        var student = await _context.Students
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == studentId);

        if (student == null)
            throw new KeyNotFoundException("Student not found.");

        var paidAmount =
            await GetEffectivePaidAmountAsync(studentId);

        return student.TotalPayable - paidAmount;
    }

    public async Task<Payment> UpdateChequeStatusAsync(
        long paymentId,
        string status,
        DateTime updatedAt)
    {
        var paymentInfo = await _context.Payments
            .AsNoTracking()
            .Where(x => x.Id == paymentId)
            .Select(x => new { x.StudentId })
            .FirstOrDefaultAsync();

        if (paymentInfo == null)
            throw new KeyNotFoundException("Payment not found.");

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.ReadCommitted);

        var student = await LockStudentAsync(paymentInfo.StudentId);

        if (student == null)
            throw new KeyNotFoundException("Student not found.");

        var payment = await _context.Payments
            .FirstOrDefaultAsync(x => x.Id == paymentId);

        if (payment == null)
            throw new KeyNotFoundException("Payment not found.");

        if (!string.Equals(
            payment.PaymentMethod,
            "Cheque",
            StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Cheque status can only be updated for cheque payments.");
        }

        if (!string.Equals(
            payment.ChequeStatus,
            "Pending",
            StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Only pending cheques can be updated. Cleared or bounced cheques are final.");
        }

        if (string.Equals(
            status,
            "Cleared",
            StringComparison.OrdinalIgnoreCase))
        {
            decimal paidAmountExcludingThisPayment =
                await GetEffectivePaidAmountAsync(
                    payment.StudentId,
                    payment.Id);

            decimal dueAmount =
                student.TotalPayable - paidAmountExcludingThisPayment;

            if (payment.Amount > dueAmount)
                throw new InvalidOperationException(
                    "This cheque cannot be cleared because it exceeds the student's current due amount.");
        }

        payment.ChequeStatus = status;
        payment.ChequeStatusUpdatedAt = updatedAt;

        await _context.SaveChangesAsync();

        await transaction.CommitAsync();

        return payment;
    }

    public async Task<PaymentReversal> ReverseAsync(
        long paymentId,
        string reason,
        DateTime reversedAt)
    {
        var paymentInfo = await _context.Payments
            .AsNoTracking()
            .Where(x => x.Id == paymentId)
            .Select(x => new { x.StudentId })
            .FirstOrDefaultAsync();

        if (paymentInfo == null)
            throw new KeyNotFoundException("Payment not found.");

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.ReadCommitted);

        var student = await LockStudentAsync(paymentInfo.StudentId);

        if (student == null)
            throw new KeyNotFoundException("Student not found.");

        var payment = await _context.Payments
            .Include(x => x.Reversal)
            .FirstOrDefaultAsync(x => x.Id == paymentId);

        if (payment == null)
            throw new KeyNotFoundException("Payment not found.");

        if (payment.Reversal != null)
            throw new InvalidOperationException(
                "This payment has already been reversed.");

        if (string.Equals(
            payment.PaymentMethod,
            "Cheque",
            StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(
                payment.ChequeStatus,
                "Cleared",
                StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Only cleared cheque payments can be reversed.");
        }

        var reversal = new PaymentReversal
        {
            PaymentId = paymentId,
            Payment = payment,
            Reason = reason.Trim(),
            ReversedAt = reversedAt
        };

        _context.PaymentReversals.Add(reversal);

        await _context.SaveChangesAsync();

        await transaction.CommitAsync();

        return reversal;
    }

    private async Task<long> GetNextReceiptNumberAsync(long branchId)
    {
        var connection = _context.Database.GetDbConnection();

        await using var command = connection.CreateCommand();

        command.Transaction =
            _context.Database.CurrentTransaction!.GetDbTransaction();

        command.CommandText = """
            INSERT INTO "BranchReceiptCounters"
                ("BranchId", "LastNumber")
            VALUES
                (@branchId, 1)
            ON CONFLICT ("BranchId")
            DO UPDATE SET
                "LastNumber" =
                    "BranchReceiptCounters"."LastNumber" + 1
            RETURNING "LastNumber";
            """;

        var parameter = command.CreateParameter();
        parameter.ParameterName = "branchId";
        parameter.Value = branchId;

        command.Parameters.Add(parameter);

        object? result = await command.ExecuteScalarAsync();

        return Convert.ToInt64(result);
    }

    private async Task<Student?> LockStudentAsync(long studentId)
    {
        var connection = _context.Database.GetDbConnection();

        await using var command = connection.CreateCommand();

        command.Transaction =
            _context.Database.CurrentTransaction!.GetDbTransaction();

        command.CommandText = """
            SELECT "Id"
            FROM "Students"
            WHERE "Id" = @studentId
            FOR UPDATE;
            """;

        var parameter = command.CreateParameter();
        parameter.ParameterName = "studentId";
        parameter.Value = studentId;

        command.Parameters.Add(parameter);

        var result = await command.ExecuteScalarAsync();

        if (result == null || result == DBNull.Value)
            return null;

        return await _context.Students
            .FirstOrDefaultAsync(x => x.Id == studentId);
    }

    private async Task<decimal> GetEffectivePaidAmountAsync(
        long studentId,
        long? excludedPaymentId = null)
    {
        var query = _context.Payments.Where(x =>
            x.StudentId == studentId &&
            !_context.PaymentReversals.Any(
                r => r.PaymentId == x.Id) &&
            (x.PaymentMethod != "Cheque" ||
             x.ChequeStatus == "Cleared"));

        if (excludedPaymentId.HasValue)
        {
            query = query.Where(
                x => x.Id != excludedPaymentId.Value);
        }

        return await query.SumAsync(
            x => (decimal?)x.Amount) ?? 0m;
    }
}
