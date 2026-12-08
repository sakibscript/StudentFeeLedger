
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class CourseDTO : IValidatableObject
    {
        public long CourseId { get; set; }

        [Range(1, long.MaxValue, ErrorMessage = "Please select a valid program.")]
        public long ProgramId { get; set; }

        [Required(ErrorMessage = "Course name is required.")]
        [StringLength(150, ErrorMessage = "Course name cannot exceed 150 characters.")]
        public string CourseName { get; set; } = string.Empty;

        [Range(typeof(decimal), "0", "9999999999999999",
            ErrorMessage = "Fee must be zero or greater.")]
        public decimal Fee { get; set; }

        public bool IsActive { get; set; } = true;

        public IEnumerable<ValidationResult> Validate(
            ValidationContext validationContext)
        {
            if (Fee != decimal.Truncate(Fee))
            {
                yield return new ValidationResult(
                    "Course fee must be a whole number.",
                    new[] { nameof(Fee) });
            }
        }
    }
}
