using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class BranchDTO
    {
        public long BranchId { get; set; }

        [Required(ErrorMessage = "Branch name is required.")]
        [StringLength(100, ErrorMessage = "Branch name cannot exceed 100 characters.")]
        public string BranchName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Branch code is required.")]
        [StringLength(20, ErrorMessage = "Branch code cannot exceed 20 characters.")]
        public string BranchCode { get; set; } = string.Empty;

        public bool IsActive { get; set; }
    }
}