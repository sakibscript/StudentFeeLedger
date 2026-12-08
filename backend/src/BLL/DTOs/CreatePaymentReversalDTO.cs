using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class CreatePaymentReversalDTO
    {
        [Required(ErrorMessage = "Reversal reason is required.")]
        [StringLength(500, ErrorMessage = "Reversal reason cannot exceed 500 characters.")]
        public string Reason { get; set; } = string.Empty;
    }
}