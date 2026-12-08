
using BLL.Services;
using Microsoft.AspNetCore.Mvc;

namespace StudentLedger.Controllers;

[ApiController]
[Route("api/branches/{branchId:long}/students/due")]
public class BranchDueReportController : ControllerBase
{
    private readonly BranchDueReportService _branchDueReportService;

    public BranchDueReportController(
        BranchDueReportService branchDueReportService)
    {
        _branchDueReportService = branchDueReportService;
    }

    [HttpGet]
    public async Task<IActionResult> GetBranchDueReport(
        long branchId,
        [FromQuery] bool onlyDue = false)
    {
        if (branchId <= 0)
        {
            return BadRequest(new
            {
                message = "A valid branch ID is required."
            });
        }

        try
        {
            var result =
                await _branchDueReportService.GetBranchDueReport(
                    branchId, onlyDue);

            if (result == null)
            {
                return NotFound(new
                {
                    message = "Branch was not found."
                });
            }

            return Ok(result);
        }
        catch (Exception)
        {
            return StatusCode(500, new
            {
                message = "Unable to retrieve branch due report at this time."
            });
        }
    }
}
