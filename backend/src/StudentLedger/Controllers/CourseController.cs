using BLL.DTOs;
using BLL.Services;
using Microsoft.AspNetCore.Mvc;

namespace StudentLedger.Controllers
{
    [Route("api/courses")]
    [ApiController]
    public class CourseController : ControllerBase
    {
        private readonly CourseService _courseService;

        public CourseController(CourseService courseService)
        {
            _courseService = courseService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var courses = await _courseService.GetAll();
            return Ok(courses);
        }

        [HttpGet("{id:long}")]
        public async Task<IActionResult> GetById(long id)
        {
            var course = await _courseService.GetById(id);

            if (course == null)
            {
                return NotFound(new { message = "Course not found." });
            }

            return Ok(course);
        }

        [HttpPost]
        public async Task<IActionResult> Add([FromBody] CourseDTO courseDTO)
        {
            try
            {
                bool result = await _courseService.Add(courseDTO);

                if (!result)
                {
                    return BadRequest(new { message = "Unable to create course." });
                }

                return StatusCode(201, new
                {
                    message = "Course created successfully."
                });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPut("{id:long}")]
        public async Task<IActionResult> Update(
            long id, [FromBody] CourseDTO courseDTO)
        {
            try
            {
                bool result = await _courseService.Update(id, courseDTO);

                if (!result)
                {
                    return BadRequest(new { message = "Unable to update course." });
                }

                return Ok(new { message = "Course updated successfully." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPatch("{id:long}")]
        public async Task<IActionResult> UpdateFee(
            long id, [FromBody] CourseFeeUpdateDTO feeDTO)
        {
            try
            {
                bool result = await _courseService.UpdateFee(id, feeDTO);

                if (!result)
                {
                    return BadRequest(new { message = "Unable to update course fee." });
                }

                return Ok(new { message = "Course fee updated successfully." });
            }
            catch (KeyNotFoundException)
            {
                return NotFound(new { message = "Course not found." });
            }
        }

        [HttpPatch("{id:long}/status")]
        public async Task<IActionResult> UpdateStatus(
            long id, [FromBody] CourseStatusDTO statusDTO)
        {
            try
            {
                bool result = await _courseService.UpdateStatus(id, statusDTO);

                if (!result)
                {
                    return BadRequest(new { message = "Unable to update course status." });
                }

                return Ok(new { message = "Course status updated successfully." });
            }
            catch (KeyNotFoundException)
            {
                return NotFound(new { message = "Course not found." });
            }
        }

        [HttpDelete("{id:long}")]
        public async Task<IActionResult> Delete(long id)
        {
            try
            {
                bool result = await _courseService.Delete(id);

                if (!result)
                {
                    return BadRequest(new { message = "Unable to delete course." });
                }

                return Ok(new { message = "Course deleted successfully." });
            }
            catch (KeyNotFoundException)
            {
                return NotFound(new { message = "Course not found." });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }
    }
}
