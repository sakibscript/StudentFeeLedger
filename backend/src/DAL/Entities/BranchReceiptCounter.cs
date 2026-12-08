namespace DAL.Entities;

public class BranchReceiptCounter
{
    public long BranchId { get; set; }

    public long LastNumber { get; set; }

    public Branch Branch { get; set; } = null!;
}