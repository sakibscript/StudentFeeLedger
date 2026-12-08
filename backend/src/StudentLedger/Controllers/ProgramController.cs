
using BLL.DTOs;
using BLL.Services;
using Microsoft.AspNetCore.Mvc;

namespace StudentLedger.Controllers
{
    [Route("api/programs")]
    [ApiController]
    public class ProgramController : ControllerBase
    {
        private readonly ProgramService _programService;

        public ProgramController(ProgramService programService)
        {
            _programService = programService;
        }

        // GET: api/programs
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var programs = await _programService.GetAll();

            return Ok(programs);
        }

        // GET: api/programs/1
        [HttpGet("{id:long}")]
        public async Task<IActionResult> GetById(long id)
        {
            var program = await _programService.GetById(id);

            if (program == null)
            {
                return NotFound(new
                {
                    message = "Program not found."
                });
            }

            return Ok(program);
        }

        // POST: api/programs
        [HttpPost]
        public async Task<IActionResult> Add(
            [FromBody] ProgramDTO programDTO)
        {
            try
            {
                var result = await _programService.Add(programDTO);

                if (!result)
                {
                    return BadRequest(new
                    {
                        message = "Unable to create program."
                    });
                }

                return StatusCode(201, new
                {
                    message = "Program created successfully."
                });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new
                {
                    message = ex.Message
                });
            }
        }

        // PUT: api/programs/1
        [HttpPut("{id:long}")]
        public async Task<IActionResult> Update(
            long id,
            [FromBody] ProgramDTO programDTO)
        {
            try
            {
                var result = await _programService.Update(id, programDTO);

                if (!result)
                {
                    return BadRequest(new
                    {
                        message = "Unable to update program."
                    });
                }

                return Ok(new
                {
                    message = "Program updated successfully."
                });
            }
            catch (KeyNotFoundException)
            {
                return NotFound(new
                {
                    message = "Program not found."
                });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new
                {
                    message = ex.Message
                });
            }
        }

        // PATCH: api/programs/1/status
        [HttpPatch("{id:long}/status")]
        public async Task<IActionResult> UpdateStatus(
            long id,
            [FromBody] ProgramStatusDTO statusDTO)
        {
            try
            {
                var result = await _programService.UpdateStatus(id, statusDTO);

                if (!result)
                {
                    return BadRequest(new
                    {
                        message = "Unable to update program status."
                    });
                }

                return Ok(new
                {
                    message = "Program status updated successfully."
                });
            }
            catch (KeyNotFoundException)
            {
                return NotFound(new
                {
                    message = "Program not found."
                });
            }
        }

        // DELETE: api/programs/1
        [HttpDelete("{id:long}")]
        public async Task<IActionResult> Delete(long id)
        {
            try
            {
                var result = await _programService.Delete(id);

                if (!result)
                {
                    return BadRequest(new
                    {
                        message = "Unable to delete program."
                    });
                }

                return Ok(new
                {
                    message = "Program deleted successfully."
                });
            }
            catch (KeyNotFoundException)
            {
                return NotFound(new
                {
                    message = "Program not found."
                });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new
                {
                    message = ex.Message
                });
            }
        }
    }
}
