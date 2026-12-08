using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs;

public class ChequeStatusUpdateDTO
{
    [Required]
    [RegularExpression("(?i)^(Cleared|Bounced)$", ErrorMessage = "Status must be Cleared or Bounced.")]
    public string Status { get; set; } = string.Empty;
}
