
using BLL.DTOs;
using BLL.Services;
using Microsoft.AspNetCore.Mvc;

namespace StudentLedger.Controllers
{
    [Route("api/students")]
    [ApiController]
    public class StudentController : ControllerBase
    {
        private readonly StudentService _studentService;

        public StudentController(StudentService studentService)
        {
            _studentService = studentService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? search)
        {
            try
            {
                var students = await _studentService.GetAll(search ?? "");

                return Ok(students);
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "Unable to retrieve students at this time."
                });
            }
        }

        [HttpGet("{id:long}")]
        public async Task<IActionResult> GetById(long id)
        {
            try
            {
                var student = await _studentService.GetById(id);

                if (student == null)
                {
                    return NotFound(new
                    {
                        message = "Student not found."
                    });
                }

                return Ok(student);
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "Unable to retrieve student details."
                });
            }
        }

        [HttpPost]
        public async Task<IActionResult> Add(
            [FromBody] StudentAdmissionDTO dto)
        {
            try
            {
                var student = await _studentService.Add(dto);

                return CreatedAtAction(
                    nameof(GetById),
                    new { id = student.StudentId },
                    student);
            }
            catch (InvalidOperationException ex)
            {
                if (ex.Message.Contains("already registered"))
                {
                    return Conflict(new { message = ex.Message });
                }

                return BadRequest(new { message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "Student admission could not be completed."
                });
            }
        }

        [HttpPut("{id:long}")]
        public async Task<IActionResult> Update(
            long id,
            [FromBody] StudentUpdateDTO dto)
        {
            try
            {
                bool result = await _studentService.Update(id, dto);

                if (!result)
                {
                    return NotFound(new
                    {
                        message = "Student not found."
                    });
                }

                return Ok(new
                {
                    message = "Student information updated successfully."
                });
            }
            catch (InvalidOperationException ex)
            {
                if (ex.Message.Contains("already registered"))
                {
                    return Conflict(new { message = ex.Message });
                }

                return BadRequest(new { message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "Student information could not be updated."
                });
            }
        }
    }
}
