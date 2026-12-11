using BLL.DTOs;
using BLL.Services;
using Microsoft.AspNetCore.Mvc;

namespace StudentLedger.Controllers
{
    [Route("api/branches")]
    [ApiController]
    public class BranchController : ControllerBase
    {
        private readonly BranchService _branchService;

        public BranchController(BranchService branchService)
        {
            _branchService = branchService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var branches = await _branchService.GetAll();
            return Ok(branches);
        }

        [HttpGet("{id:long}")]
        public async Task<IActionResult> GetById(long id)
        {
            var branch = await _branchService.GetById(id);
            if (branch == null)
                return NotFound(new { message = "Branch not found." });

            return Ok(branch);
        }

        [HttpPost]
        public async Task<IActionResult> Add([FromBody] BranchDTO branchDTO)
        {
            try
            {
                var result = await _branchService.Add(branchDTO);
                if (!result)
                    return BadRequest(new { message = "Unable to create branch." });

                return StatusCode(201, new { message = "Branch created successfully." });
            }
            catch (InvalidOperationException ex)
            {
                if (ex.Message == "A branch with this code already exists.")
                    return Conflict(new { message = ex.Message });

                return BadRequest(new { message = "Unable to create branch." });
            }
        }

        [HttpPut("{id:long}")]
        public async Task<IActionResult> Update(long id, [FromBody] BranchDTO branchDTO)
        {
            try
            {
                var result = await _branchService.Update(id, branchDTO);
                if (!result)
                    return NotFound(new { message = "Branch not found or could not be updated." });

                return Ok(new { message = "Branch updated successfully." });
            }
            catch (InvalidOperationException ex)
            {
                if (ex.Message == "A branch with this code already exists.")
                    return Conflict(new { message = ex.Message });

                return BadRequest(new { message = "Unable to update branch." });
            }
        }
    }
}
