using DAL.Entities;

namespace DAL.Interfaces;

public interface IPaymentRepo
{
    Task<Payment> CreateAsync(long studentId, Payment payment);
    Task<List<Payment>> GetByStudentAsync(long studentId);
    Task<decimal> GetDueBalanceAsync(long studentId);
    Task<Payment> UpdateChequeStatusAsync(long paymentId, string status, DateTime updatedAt);
    Task<PaymentReversal> ReverseAsync(long paymentId, string reason, DateTime reversedAt);
}
