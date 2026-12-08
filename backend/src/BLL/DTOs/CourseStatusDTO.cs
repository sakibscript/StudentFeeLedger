using System.ComponentModel.DataAnnotations;

namespace BLL.DTOs
{
    public class CourseStatusDTO
    {
        [Required]
        public bool IsActive { get; set; }
    }
}
