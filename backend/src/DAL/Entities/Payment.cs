
namespace DAL.Entities;

public class Payment
{
    public long Id { get; set; }

    public long StudentId { get; set; }

    public long BranchId { get; set; }

    public string ReceiptNumber { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public DateTime ReceivedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    // Cash, Cheque, BankTransfer, MobileBanking
    public string PaymentMethod { get; set; } = string.Empty;

    // Cheque information
    public string? ChequeNumber { get; set; }

    public DateTime? ChequeDate { get; set; }

    // Bank information
    public string? BankName { get; set; }

    // Bank Transfer / Mobile Banking information
    public string? TransactionId { get; set; }

    public string? ProviderName { get; set; }

    public string? SenderMobileNumber { get; set; }

    // Only applicable for Cheque payments
    // Pending, Cleared, Bounced
    public string? ChequeStatus { get; set; }

    public DateTime? ChequeStatusUpdatedAt { get; set; }

    public Student Student { get; set; } = null!;

    public Branch Branch { get; set; } = null!;

    public PaymentReversal? Reversal { get; set; }
}
