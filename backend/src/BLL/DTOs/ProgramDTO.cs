using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class ProgramDTO
    {
        public long ProgramId { get; set; }

        [Required(ErrorMessage = "Program name is required.")]
        [StringLength(100, ErrorMessage = "Program name cannot exceed 100 characters.")]
        public string ProgramName { get; set; } = string.Empty;

        public bool IsActive { get; set; }
    }
}