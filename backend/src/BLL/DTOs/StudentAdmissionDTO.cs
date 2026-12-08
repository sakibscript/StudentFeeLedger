
using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;

namespace BLL.DTOs
{
    public class StudentAdmissionDTO : IValidatableObject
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

        [Range(1, long.MaxValue,
            ErrorMessage = "Select a valid branch.")]
        public long BranchId { get; set; }

        [Range(1, long.MaxValue,
            ErrorMessage = "Select a valid program.")]
        public long ProgramId { get; set; }

        [Required]
        [MinLength(1, ErrorMessage = "Select at least one course.")]
        public List<long> CourseIds { get; set; } = new();

        [Range(typeof(decimal), "0", "100",
            ErrorMessage = "Discount must be between 0 and 100.")]
        public decimal DiscountPercentage { get; set; }

        public IEnumerable<ValidationResult> Validate(
            ValidationContext validationContext)
        {
            if (DiscountPercentage !=
                decimal.Round(DiscountPercentage, 2))
            {
                yield return new ValidationResult(
                    "Discount can have maximum 2 decimal places.",
                    new[] { nameof(DiscountPercentage) });
            }

            if (CourseIds == null || CourseIds.Count == 0)
            {
                yield break;
            }

            if (CourseIds.Any(id => id <= 0))
            {
                yield return new ValidationResult(
                    "Invalid course ID.",
                    new[] { nameof(CourseIds) });
            }

            if (CourseIds.Distinct().Count() != CourseIds.Count)
            {
                yield return new ValidationResult(
                    "Duplicate course selection is not allowed.",
                    new[] { nameof(CourseIds) });
            }
        }
    }
}
