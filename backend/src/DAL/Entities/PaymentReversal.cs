namespace DAL.Entities;

public class PaymentReversal
{
    public long Id { get; set; }

    public long PaymentId { get; set; }

    public DateTime ReversedAt { get; set; }

    public string Reason { get; set; } = string.Empty;

    public Payment Payment { get; set; } = null!;
}