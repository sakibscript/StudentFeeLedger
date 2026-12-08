
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class CourseFeeUpdateDTO : IValidatableObject
    {
        [Range(typeof(decimal), "0", "9999999999999999",
            ErrorMessage = "Fee must be zero or greater.")]
        public decimal Fee { get; set; }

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
