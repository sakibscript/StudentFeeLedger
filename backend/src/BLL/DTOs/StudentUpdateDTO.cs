
using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class StudentUpdateDTO
    {
        [Required(ErrorMessage = "Student name is required.")]
        [StringLength(150)]
        public string StudentName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mobile number is required.")]
        [RegularExpression(
            @"^(\+?88)?01[3-9]\d{8}$",
            ErrorMessage = "Enter a valid Bangladesh mobile number.")]
        public string MobileNumber { get; set; } = string.Empty;

        [EmailAddress(ErrorMessage = "Invalid email address.")]
        [StringLength(150)]
        public string? Email { get; set; }

        [StringLength(500)]
        public string? Address { get; set; }
    }
}
