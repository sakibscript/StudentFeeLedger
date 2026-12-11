using BLL.DTOs;
using DAL.Entities;
using DAL.Interfaces;

namespace BLL.Services;

public class PaymentService
{
    private readonly IPaymentRepo _paymentRepo;

    public PaymentService(IPaymentRepo paymentRepo)
    {
        _paymentRepo = paymentRepo;
    }

    public async Task<PaymentDTO> CreateAsync(long studentId, CreatePaymentDTO dto)
    {
        if (studentId <= 0)
            throw new ArgumentException("A valid student ID is required.");

        if (dto.Amount <= 0 || decimal.Truncate(dto.Amount) != dto.Amount)
            throw new ArgumentException("Payment amount must be a positive whole number.");

        string method = (dto.PaymentMethod ?? string.Empty).Trim();
        string[] allowedMethods = { "Cash", "Cheque", "BankTransfer", "MobileBanking" };
        method = allowedMethods.FirstOrDefault(x =>
            string.Equals(x, method, StringComparison.OrdinalIgnoreCase))
            ?? throw new ArgumentException("Payment method must be Cash, Cheque, BankTransfer, or MobileBanking.");

        string? chequeNumber = Clean(dto.ChequeNumber);
        string? chequeBankName = Clean(dto.BankName);
        string? transactionId = Clean(dto.TransactionId);
        string? providerName = Clean(dto.ProviderName);
        string? senderMobile = Clean(dto.SenderMobileNumber);

        if (method == "Cheque")
        {
            Require(chequeNumber, "Cheque number is required for cheque payments.");
            Require(chequeBankName, "Bank name is required for cheque payments.");
            if (!dto.ChequeDate.HasValue)
                throw new ArgumentException("Cheque date is required for cheque payments.");
        }
        else if (method == "BankTransfer")
        {
            Require(chequeBankName, "Bank name is required for bank transfers.");
            Require(transactionId, "Transaction ID is required for bank transfers.");
        }
        else if (method == "MobileBanking")
        {
            Require(providerName, "Provider name is required for mobile banking payments.");
            Require(transactionId, "Transaction ID is required for mobile banking payments.");
            Require(senderMobile, "Sender mobile number is required for mobile banking payments.");
        }

        DateTime receivedAt = NormalizeReceivedAt(dto.ReceivedAt);
        if (receivedAt > DateTime.UtcNow.AddMinutes(1))
            throw new ArgumentException("Future payment dates are not allowed.");

        var payment = new Payment
        {
            Amount = dto.Amount,
            ReceivedAt = receivedAt,
            CreatedAt = DateTime.UtcNow,
            PaymentMethod = method,
            ChequeNumber = method == "Cheque" ? chequeNumber : null,
            ChequeDate = method == "Cheque" && dto.ChequeDate.HasValue
                ? DateTime.SpecifyKind(dto.ChequeDate.Value.Date, DateTimeKind.Utc)
                : null,
            BankName = method is "Cheque" or "BankTransfer" ? chequeBankName : null,
            TransactionId = method is "BankTransfer" or "MobileBanking" ? transactionId : null,
            ProviderName = method == "MobileBanking" ? providerName : null,
            SenderMobileNumber = method == "MobileBanking" ? senderMobile : null,
            ChequeStatus = method == "Cheque" ? "Pending" : null,
            ChequeStatusUpdatedAt = null
        };

        var created = await _paymentRepo.CreateAsync(studentId, payment);
        return MapPayment(created);
    }

    public async Task<List<PaymentDTO>> GetStudentPaymentsAsync(long studentId)
    {
        var payments = await _paymentRepo.GetByStudentAsync(studentId);
        return payments.Select(MapPayment).ToList();
    }

    public Task<decimal> GetDueBalanceAsync(long studentId)
    {
        return _paymentRepo.GetDueBalanceAsync(studentId);
    }

    public async Task<PaymentDTO> UpdateChequeStatusAsync(long paymentId, ChequeStatusUpdateDTO dto)
    {
        string status = (dto.Status ?? string.Empty).Trim();
        if (status.Equals("Cleared", StringComparison.OrdinalIgnoreCase))
            status = "Cleared";
        else if (status.Equals("Bounced", StringComparison.OrdinalIgnoreCase))
            status = "Bounced";
        else
            throw new ArgumentException("Cheque status must be Cleared or Bounced.");

        var payment = await _paymentRepo.UpdateChequeStatusAsync(paymentId, status, DateTime.UtcNow);
        return MapPayment(payment);
    }

    public async Task<PaymentReversalDTO> ReverseAsync(long paymentId, CreatePaymentReversalDTO dto)
    {
        string reason = (dto.Reason ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(reason))
            throw new ArgumentException("Reversal reason is required.");

        var reversal = await _paymentRepo.ReverseAsync(paymentId, reason, DateTime.UtcNow);
        return new PaymentReversalDTO
        {
            ReversalId = reversal.Id,
            PaymentId = reversal.PaymentId,
            ReceiptNumber = reversal.Payment?.ReceiptNumber ?? string.Empty,
            Amount = reversal.Payment?.Amount ?? 0m,
            ReversedAt = reversal.ReversedAt,
            Reason = reversal.Reason
        };
    }

    private static PaymentDTO MapPayment(Payment payment)
    {
        return new PaymentDTO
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
            ChequeStatusUpdatedAt = payment.ChequeStatusUpdatedAt,
            IsReversed = payment.Reversal != null
        };
    }

    private static string? Clean(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private static void Require(string? value, string message)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException(message);
    }

    // Assignment dates are interpreted as Asia/Dhaka local time when no UTC offset is supplied.
    private static DateTime NormalizeReceivedAt(DateTime? value)
    {
        if (!value.HasValue)
            return DateTime.UtcNow;

        if (value.Value.Kind == DateTimeKind.Utc)
            return value.Value;

        // The UI submits a date/time without an offset as Bangladesh local time.
        // Convert that wall-clock value to UTC and explicitly mark the resulting
        // DateTime as UTC for Npgsql timestamp with time zone columns.
        DateTime dhakaLocal = DateTime.SpecifyKind(value.Value, DateTimeKind.Unspecified);
        DateTime utc = dhakaLocal.AddHours(-6);
        return DateTime.SpecifyKind(utc, DateTimeKind.Utc);
    }
}
