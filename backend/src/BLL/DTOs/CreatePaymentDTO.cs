
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class CreatePaymentDTO : IValidatableObject
    {
        [Range(typeof(decimal), "1", "999999999",
            ErrorMessage = "Payment amount must be greater than zero.")]
        public decimal Amount { get; set; }

        public DateTime? ReceivedAt { get; set; }

        [Required(ErrorMessage = "Payment method is required.")]
        [RegularExpression(
            @"(?i)^(Cash|Cheque|BankTransfer|MobileBanking)$",
            ErrorMessage = "Invalid payment method.")]
        public string PaymentMethod { get; set; } = string.Empty;

        [StringLength(100)]
        public string? ChequeNumber { get; set; }

        public DateTime? ChequeDate { get; set; }

        [StringLength(150)]
        public string? BankName { get; set; }

        [StringLength(100)]
        public string? TransactionId { get; set; }

        [StringLength(100)]
        public string? ProviderName { get; set; }

        [StringLength(20)]
        public string? SenderMobileNumber { get; set; }

        public IEnumerable<ValidationResult> Validate(
            ValidationContext validationContext)
        {
            if (Amount != decimal.Truncate(Amount))
            {
                yield return new ValidationResult(
                    "Payment amount must be a whole number.",
                    new[] { nameof(Amount) });
            }
        }
    }
}
