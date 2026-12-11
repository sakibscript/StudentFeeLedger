
using BLL.DTOs;
using DAL.Interfaces;

namespace BLL.Services;

public class BranchDueReportService
{
    private readonly IBranchDueReportRepo _branchDueReportRepo;

    public BranchDueReportService(
        IBranchDueReportRepo branchDueReportRepo)
    {
        _branchDueReportRepo = branchDueReportRepo;
    }

    public async Task<BranchDueReportDTO?> GetBranchDueReport(
        long branchId,
        bool onlyDue = false)
    {
        var branch = await _branchDueReportRepo.GetBranchById(branchId);

        if (branch == null)
        {
            return null;
        }

        var students =
            await _branchDueReportRepo.GetStudentsByBranchId(branchId);

        var reportItems = students.Select(student =>
        {
            var totalPaid = student.Payments
                .Where(payment =>
                    payment.Reversal == null &&
                    (payment.PaymentMethod != "Cheque" ||
                     payment.ChequeStatus == "Cleared"))
                .Sum(payment => payment.Amount);

            var totalDue = Math.Max(
                0m,
                student.TotalPayable - totalPaid
            );

            return new BranchDueReportItemDTO
            {
                StudentId = student.Id,
                StudentName = student.Name,
                MobileNumber = student.Mobile,
                Email = student.Email,
                Address = student.Address,
                ProgramName = student.Program?.Name ?? string.Empty,

                TotalPayable = student.TotalPayable,
                TotalPaid = totalPaid,
                TotalDue = totalDue,

                Payments = student.Payments
                    .OrderByDescending(payment => payment.ReceivedAt)
                    .Select(payment => new PaymentDTO
                    {
                        PaymentId = payment.Id,
                        StudentId = payment.StudentId,
                        BranchId = payment.BranchId,
                        ReceiptNumber = payment.ReceiptNumber,
                        Amount = payment.Amount,
                        ReceivedAt = payment.ReceivedAt,
                        CreatedAt = payment.CreatedAt,

                        PaymentMethod = payment.PaymentMethod,

                        ChequeNumber = payment.ChequeNumber,
                        ChequeDate = payment.ChequeDate,
                        BankName = payment.BankName,

                        TransactionId = payment.TransactionId,
                        ProviderName = payment.ProviderName,
                        SenderMobileNumber = payment.SenderMobileNumber,

                        ChequeStatus = payment.ChequeStatus,
                        ChequeStatusUpdatedAt =
                            payment.ChequeStatusUpdatedAt,

                        IsReversed = payment.Reversal != null
                    })
                    .ToList()
            };
        });

        if (onlyDue)
        {
            reportItems = reportItems
                .Where(x => x.TotalDue > 0);
        }

        var resultStudents = reportItems
            .OrderByDescending(x => x.TotalDue)
            .ThenBy(x => x.StudentName)
            .ToList();

        return new BranchDueReportDTO
        {
            BranchId = branch.Id,
            BranchName = branch.Name,
            TotalDue = resultStudents.Sum(x => x.TotalDue),
            Students = resultStudents
        };
    }
}
