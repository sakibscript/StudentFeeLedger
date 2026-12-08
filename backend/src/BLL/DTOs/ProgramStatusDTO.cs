
using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class ProgramStatusDTO
    {
        [Required]
        public bool IsActive { get; set; }
    }
}
